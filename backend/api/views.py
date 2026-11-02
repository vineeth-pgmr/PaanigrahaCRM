from datetime import datetime, timezone as datetime_timezone

from django.db import transaction
from django.utils import timezone
from django.utils.dateparse import parse_date
from django.db.models.deletion import ProtectedError
from rest_framework import generics, permissions, serializers, status
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.exceptions import (
    AuthenticationFailed,
    NotFound,
    PermissionDenied,
    ValidationError,
)
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.serializers import (
    TokenObtainPairSerializer,
    TokenRefreshSerializer,
)
from rest_framework_simplejwt.tokens import AccessToken, RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from .models import (
    EmployeeManagementEvent,
    EmployeeProfile,
    InventoryItem,
    LoginSession,
    OrganizationOption,
)
from .serializers import (
    EmployeeCreationSerializer,
    EmployeeManagementEventSerializer,
    EmployeeProfileSerializer,
    EmployeeRegistrationSerializer,
    InventoryItemSerializer,
    ManagedEmployeeLoginAccessSerializer,
    ManagedEmployeePasswordResetSerializer,
    ManagedEmployeeUpdateSerializer,
    OrganizationOptionCreateSerializer,
    OrganizationOptionSerializer,
)


def user_role(user):
    if not user.is_authenticated:
        return None
    if user.is_superuser:
        return EmployeeProfile.Role.ADMIN
    try:
        return user.employee_profile.role
    except EmployeeProfile.DoesNotExist:
        if user.is_staff:
            return EmployeeProfile.Role.ADMIN
        return None


class IsAdministrator(permissions.BasePermission):
    def has_permission(self, request, view):
        return user_role(request.user) == EmployeeProfile.Role.ADMIN


def record_employee_management_event(employee, actor, action):
    try:
        actor_profile = actor.employee_profile
    except EmployeeProfile.DoesNotExist:
        actor_profile = None
    actor_name = (
        actor_profile.full_name
        if actor_profile
        else actor.get_full_name() or actor.get_username()
    )
    EmployeeManagementEvent.objects.create(
        employee=employee,
        employee_identifier=employee.employee_id,
        employee_name=employee.full_name,
        action=action,
        performed_by=actor,
        performed_by_employee_id=(
            actor_profile.employee_id if actor_profile else ''
        ),
        performed_by_name=actor_name,
    )


class CanManageEmployeeDirectory(permissions.BasePermission):
    def has_permission(self, request, view):
        user = request.user
        if not user.is_authenticated:
            return False
        if user_role(user) == EmployeeProfile.Role.ADMIN:
            return True
        try:
            return user.employee_profile.can_manage_employee_directory
        except EmployeeProfile.DoesNotExist:
            return False


class CanManageInventory(permissions.BasePermission):
    def has_permission(self, request, view):
        user = request.user
        if not user.is_authenticated:
            return False
        if user_role(user) == EmployeeProfile.Role.ADMIN:
            return True
        try:
            return user.employee_profile.can_manage_inventory
        except EmployeeProfile.DoesNotExist:
            return False


def get_managed_employee(pk, user):
    queryset = EmployeeProfile.objects.select_related(
        'user',
        'office_location',
        'department',
        'created_by',
    )
    if user_role(user) != EmployeeProfile.Role.ADMIN:
        queryset = queryset.exclude(
            role=EmployeeProfile.Role.ADMIN,
        ).exclude(user__is_staff=True).exclude(user__is_superuser=True)
    try:
        return queryset.get(pk=pk)
    except EmployeeProfile.DoesNotExist as exc:
        raise NotFound('Employee account not found.') from exc


def token_expiry(token):
    return datetime.fromtimestamp(token['exp'], tz=datetime_timezone.utc)


def record_login_session(user, token_data):
    access = AccessToken(token_data['access'])
    refresh = RefreshToken(token_data['refresh'])
    LoginSession.objects.create(
        user=user,
        refresh_jti=refresh['jti'],
        access_expires_at=token_expiry(access),
        refresh_expires_at=token_expiry(refresh),
    )


class OrganizationOptionListCreateView(APIView):
    def get_permissions(self):
        if self.request.method == 'POST':
            return [IsAdministrator()]
        return [permissions.IsAuthenticated()]

    def get(self, request):
        options = OrganizationOption.objects.all()
        if not options.filter(category=OrganizationOption.Category.PAYMENT_METHOD).exists():
            default_methods = ['UPI', 'Bank Transfer', 'Cash', 'Card', 'Cheque', 'Other']
            for name in default_methods:
                OrganizationOption.objects.get_or_create(
                    category=OrganizationOption.Category.PAYMENT_METHOD,
                    name=name,
                )
            options = OrganizationOption.objects.all()

        return Response({
            'office_locations': OrganizationOptionSerializer(
                options.filter(category=OrganizationOption.Category.OFFICE_LOCATION),
                many=True,
            ).data,
            'departments': OrganizationOptionSerializer(
                options.filter(category=OrganizationOption.Category.DEPARTMENT),
                many=True,
            ).data,
            'item_types': OrganizationOptionSerializer(
                options.filter(category=OrganizationOption.Category.ITEM_TYPE),
                many=True,
            ).data,
            'payment_methods': OrganizationOptionSerializer(
                options.filter(category=OrganizationOption.Category.PAYMENT_METHOD),
                many=True,
            ).data,
        })

    def post(self, request):
        serializer = OrganizationOptionCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        option = serializer.save()
        return Response(
            OrganizationOptionSerializer(option).data,
            status=status.HTTP_201_CREATED,
        )


class OrganizationOptionDeleteView(APIView):
    permission_classes = [IsAdministrator]

    def patch(self, request, pk):
        try:
            option = OrganizationOption.objects.get(pk=pk)
        except OrganizationOption.DoesNotExist as exc:
            from rest_framework.exceptions import NotFound

            raise NotFound('Organization option not found.') from exc

        new_name = request.data.get('name', '').strip()
        if not new_name:
            return Response({'name': ['Name is required.']}, status=status.HTTP_400_BAD_REQUEST)
        if OrganizationOption.objects.filter(category=option.category, name__iexact=new_name).exclude(pk=option.pk).exists():
            return Response({'name': ['An option with this name already exists.']}, status=status.HTTP_400_BAD_REQUEST)

        old_name = option.name
        option.name = new_name
        option.save(update_fields=['name'])
        if option.category == OrganizationOption.Category.PAYMENT_METHOD:
            from accountsmgmt.models import SalesEntry
            SalesEntry.objects.filter(payment_method__iexact=old_name).update(payment_method=new_name)
        return Response(OrganizationOptionSerializer(option).data)

    def delete(self, request, pk):
        try:
            option = OrganizationOption.objects.get(pk=pk)
        except OrganizationOption.DoesNotExist as exc:
            from rest_framework.exceptions import NotFound

            raise NotFound('Organization option not found.') from exc

        if (
            option.category == OrganizationOption.Category.ITEM_TYPE
            and InventoryItem.objects.filter(item_type__iexact=option.name).exists()
        ):
            raise PermissionDenied('This item type is used by inventory and cannot be deleted.')
        try:
            option.delete()
        except ProtectedError as exc:
            raise PermissionDenied(
                'This option is assigned to an employee and cannot be deleted.'
            ) from exc
        return Response(status=status.HTTP_204_NO_CONTENT)


class AdminTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        data = super().validate(attrs)
        if not self.user.is_staff:
            raise AuthenticationFailed('Administrator credentials are required.')
        record_login_session(self.user, data)
        return data


class AdminTokenObtainPairView(TokenObtainPairView):
    serializer_class = AdminTokenObtainPairSerializer


class EmployeeTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        data = super().validate(attrs)
        if self.user.is_staff:
            raise AuthenticationFailed('Use the administrator sign-in.')
        record_login_session(self.user, data)
        return data


class EmployeeTokenObtainPairView(TokenObtainPairView):
    serializer_class = EmployeeTokenObtainPairSerializer


class TrackedTokenRefreshSerializer(TokenRefreshSerializer):
    def validate(self, attrs):
        refresh = RefreshToken(attrs['refresh'])
        login_session = LoginSession.objects.filter(
            refresh_jti=refresh['jti'],
            user_id=refresh['user_id'],
        ).first()
        if login_session and login_session.logout_at is not None:
            raise AuthenticationFailed('This login session has ended.')
        data = super().validate(attrs)
        if login_session:
            access = AccessToken(data['access'])
            login_session.access_expires_at = token_expiry(access)
            update_fields = ['access_expires_at']
            if data.get('refresh'):
                refreshed_token = RefreshToken(data['refresh'])
                login_session.refresh_jti = refreshed_token['jti']
                login_session.refresh_expires_at = token_expiry(refreshed_token)
                update_fields.extend(['refresh_jti', 'refresh_expires_at'])
            login_session.save(update_fields=update_fields)
        return data


class TrackedTokenRefreshView(TokenRefreshView):
    serializer_class = TrackedTokenRefreshSerializer


class EmployeeLogoutView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        raw_refresh = request.data.get('refresh')
        if not raw_refresh:
            raise ValidationError({'refresh': 'A refresh token is required.'})
        try:
            refresh = RefreshToken(raw_refresh)
        except TokenError as exc:
            raise ValidationError({'refresh': 'The refresh token is invalid or expired.'}) from exc
        if str(refresh['user_id']) != str(request.user.pk):
            raise PermissionDenied('This refresh token belongs to a different account.')
        LoginSession.objects.filter(
            user=request.user,
            refresh_jti=refresh['jti'],
            logout_at__isnull=True,
        ).update(logout_at=timezone.now())
        return Response(status=status.HTTP_204_NO_CONTENT)


class LoginSessionSerializer(serializers.ModelSerializer):
    employee_name = serializers.CharField(source='user.employee_profile.full_name')
    username = serializers.CharField(source='user.username')
    employee_id = serializers.CharField(source='user.employee_profile.employee_id')
    role = serializers.CharField(source='user.employee_profile.get_role_display')
    is_active = serializers.SerializerMethodField()

    class Meta:
        model = LoginSession
        fields = (
            'id',
            'employee_name',
            'username',
            'employee_id',
            'role',
            'login_at',
            'logout_at',
            'is_active',
        )

    def get_is_active(self, session):
        return (
            session.logout_at is None
            and session.refresh_expires_at > timezone.now()
            and session.user.is_active
        )


class AdminLoginSessionListView(generics.ListAPIView):
    permission_classes = [IsAdministrator]
    serializer_class = LoginSessionSerializer

    def get_queryset(self):
        queryset = LoginSession.objects.select_related(
            'user',
            'user__employee_profile',
        ).filter(
            user__employee_profile__role__in=(
                EmployeeProfile.Role.MANAGER,
                EmployeeProfile.Role.TEAM_LEADER,
                EmployeeProfile.Role.EMPLOYEE,
            ),
        )
        date_filters = (
            ('from_date', 'login_at__date__gte'),
            ('to_date', 'login_at__date__lte'),
        )
        parsed_dates = {}
        for parameter, lookup in date_filters:
            value = self.request.query_params.get(parameter)
            if value:
                parsed_date = parse_date(value)
                if parsed_date is None:
                    raise ValidationError({parameter: 'Use a valid YYYY-MM-DD date.'})
                parsed_dates[parameter] = parsed_date
                queryset = queryset.filter(**{lookup: parsed_date})
        if (
            parsed_dates.get('from_date')
            and parsed_dates.get('to_date')
            and parsed_dates['from_date'] > parsed_dates['to_date']
        ):
            raise ValidationError({
                'from_date': 'Start date must be on or before the end date.',
            })
        return queryset


class AdminEmployeeManagementEventListView(generics.ListAPIView):
    permission_classes = [IsAdministrator]
    serializer_class = EmployeeManagementEventSerializer
    queryset = EmployeeManagementEvent.objects.all()

    def get_queryset(self):
        queryset = super().get_queryset()
        parsed_dates = {}
        for parameter, lookup in (
            ('from_date', 'created_at__date__gte'),
            ('to_date', 'created_at__date__lte'),
        ):
            value = self.request.query_params.get(parameter)
            if value:
                parsed_date = parse_date(value)
                if parsed_date is None:
                    raise ValidationError({parameter: 'Use a valid YYYY-MM-DD date.'})
                parsed_dates[parameter] = parsed_date
                queryset = queryset.filter(**{lookup: parsed_date})
        if (
            parsed_dates.get('from_date')
            and parsed_dates.get('to_date')
            and parsed_dates['from_date'] > parsed_dates['to_date']
        ):
            raise ValidationError({
                'from_date': 'Start date must be on or before the end date.',
            })
        return queryset


class EmployeeRegistrationView(APIView):
    permission_classes = [permissions.AllowAny]

    @transaction.atomic
    def post(self, request):
        serializer = EmployeeRegistrationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        employee = EmployeeProfile.objects.select_related('created_by').get(user=user)
        if not employee.created_by and request.user.is_authenticated:
            employee.created_by = request.user
            employee.save(update_fields=['created_by'])
        record_employee_management_event(
            employee,
            request.user if request.user.is_authenticated else user,
            EmployeeManagementEvent.Action.CREATED,
        )
        refresh = RefreshToken.for_user(user)
        token_data = {
            'access': str(refresh.access_token),
            'refresh': str(refresh),
        }
        record_login_session(user, token_data)
        return Response(
            {
                'employee': EmployeeProfileSerializer(
                    employee,
                    context={'request': request},
                ).data,
                **token_data,
            },
            status=status.HTTP_201_CREATED,
        )


class CurrentEmployeeView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        role = user_role(request.user)
        try:
            employee = request.user.employee_profile
        except EmployeeProfile.DoesNotExist:
            employee = None

        if employee:
            data = EmployeeProfileSerializer(
                employee,
                context={'request': request},
            ).data
        else:
            data = {
                'employee_id': '',
                'username': request.user.get_username(),
                'full_name': request.user.get_full_name() or request.user.get_username(),
                'designation': 'Administrator' if role == EmployeeProfile.Role.ADMIN else '',
                'role': role,
                'date_of_birth': None,
                'age': None,
                'phone_number': '',
                'office_phone': '',
                'personal_email': '',
                'date_of_joining': None,
                'date_of_leaving': None,
                'basic_salary': None,
                'profile_picture': None,
                'is_active': request.user.is_active,
            }
        can_manage_employee_dir = (
            role == EmployeeProfile.Role.ADMIN
            or bool(
                employee
                and employee.can_manage_employee_directory
            )
        )
        data['can_create_roles'] = (
            [choice[0] for choice in EmployeeProfile.Role.choices]
            if role == EmployeeProfile.Role.ADMIN
            else (
                [EmployeeProfile.Role.EMPLOYEE, EmployeeProfile.Role.TEAM_LEADER]
                if role == EmployeeProfile.Role.MANAGER
                else (
                    [EmployeeProfile.Role.EMPLOYEE]
                    if can_manage_employee_dir
                    else []
                )
            )
        )
        data['can_manage_employee_directory'] = can_manage_employee_dir
        data['can_manage_inventory'] = (
            role == EmployeeProfile.Role.ADMIN
            or bool(employee and employee.can_manage_inventory)
        )
        dept_name = (
            (employee.department.name or '').strip().lower()
            if employee and employee.department
            else ''
        )
        data['can_manage_sales'] = (
            role == EmployeeProfile.Role.ADMIN
            or bool(employee and employee.can_manage_sales)
            or dept_name == 'accounts'
        )
        return Response(data)


class EmployeeListView(generics.ListAPIView):
    serializer_class = EmployeeProfileSerializer
    permission_classes = [CanManageEmployeeDirectory]

    def get_queryset(self):
        queryset = EmployeeProfile.objects.select_related(
            'user',
            'office_location',
            'department',
            'created_by',
        )
        if user_role(self.request.user) != EmployeeProfile.Role.ADMIN:
            queryset = queryset.exclude(
                role=EmployeeProfile.Role.ADMIN,
            ).exclude(user__is_staff=True).exclude(user__is_superuser=True)
        account_status = self.request.query_params.get('status', 'active')
        if account_status == 'active':
            queryset = queryset.filter(user__is_active=True, deleted_at__isnull=True)
        elif account_status == 'disabled':
            queryset = queryset.filter(user__is_active=False, deleted_at__isnull=True)
        elif account_status == 'deleted':
            queryset = queryset.filter(deleted_at__isnull=False)
        else:
            raise ValidationError({'status': 'Use active, disabled, or deleted.'})
        return queryset.order_by('full_name')


class InventoryItemListCreateView(generics.ListCreateAPIView):
    serializer_class = InventoryItemSerializer
    permission_classes = [CanManageInventory]

    def get_queryset(self):
        return InventoryItem.objects.select_related(
            'office_location',
            'created_by',
        ).prefetch_related(
            'assigned_to',
        )

    def perform_create(self, serializer):
        user = self.request.user
        extra_kwargs = {}
        if user.is_authenticated:
            extra_kwargs['created_by'] = user
        serializer.save(**extra_kwargs)


class InventoryItemDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = InventoryItemSerializer
    permission_classes = [CanManageInventory]
    queryset = InventoryItem.objects.select_related(
        'office_location',
        'created_by',
    ).prefetch_related(
        'assigned_to',
    )


class InventoryAssigneeListView(APIView):
    permission_classes = [CanManageInventory]

    def get(self, request):
        queryset = EmployeeProfile.objects.filter(
            user__is_active=True,
            deleted_at__isnull=True,
        )
        if user_role(request.user) != EmployeeProfile.Role.ADMIN:
            queryset = queryset.exclude(
                role=EmployeeProfile.Role.ADMIN,
            ).exclude(user__is_staff=True).exclude(user__is_superuser=True)
        return Response(list(queryset.order_by('full_name').values(
            'id',
            'employee_id',
            'full_name',
        )))


class ManagedEmployeeDetailView(APIView):
    permission_classes = [CanManageEmployeeDirectory]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_object(self, pk, user):
        return get_managed_employee(pk, user)

    def get(self, request, pk):
        employee = self.get_object(pk, request.user)
        return Response(
            EmployeeProfileSerializer(employee, context={'request': request}).data
        )

    def patch(self, request, pk):
        employee = self.get_object(pk, request.user)
        is_administrator = user_role(request.user) == EmployeeProfile.Role.ADMIN
        if not is_administrator and 'role' in request.data:
            raise PermissionDenied('Only administrators can change employee roles.')
        if not is_administrator and 'can_manage_employee_directory' in request.data:
            raise PermissionDenied(
                'Only administrators can change employee management access.'
            )
        if not is_administrator and 'can_manage_inventory' in request.data:
            raise PermissionDenied(
                'Only administrators can change inventory management access.'
            )
        if not is_administrator and 'can_manage_sales' in request.data:
            raise PermissionDenied(
                'Only administrators can change sales management access.'
            )
        if employee.deleted_at is not None:
            raise PermissionDenied('Restore this employee before editing the account.')
        if (
            is_administrator
            and
            employee.user_id == request.user.pk
            and request.data.get('role', employee.role) != EmployeeProfile.Role.ADMIN
        ):
            raise PermissionDenied('You cannot remove your own administrator access.')
        serializer = ManagedEmployeeUpdateSerializer(
            employee,
            data=request.data,
            partial=True,
            context={'request': request},
        )
        serializer.is_valid(raise_exception=True)
        employee = serializer.save()
        return Response(
            EmployeeProfileSerializer(employee, context={'request': request}).data
        )

    @transaction.atomic
    def delete(self, request, pk):
        employee = self.get_object(pk, request.user)
        if employee.user_id == request.user.pk:
            raise PermissionDenied('You cannot delete your own account.')
        employee.soft_delete()
        record_employee_management_event(
            employee,
            request.user,
            EmployeeManagementEvent.Action.DELETED,
        )
        return Response(status=status.HTTP_204_NO_CONTENT)


class ManagedEmployeeRestoreView(APIView):
    permission_classes = [CanManageEmployeeDirectory]

    @transaction.atomic
    def post(self, request, pk):
        employee = get_managed_employee(pk, request.user)
        if employee.deleted_at is None:
            raise PermissionDenied('This employee is not deleted.')
        employee.restore()
        record_employee_management_event(
            employee,
            request.user,
            EmployeeManagementEvent.Action.RESTORED,
        )
        return Response(
            EmployeeProfileSerializer(employee, context={'request': request}).data
        )


class ManagedEmployeePasswordResetView(APIView):
    permission_classes = [CanManageEmployeeDirectory]

    def post(self, request, pk):
        employee = get_managed_employee(pk, request.user)
        if employee.deleted_at is not None:
            raise PermissionDenied('Restore this employee before resetting a password.')
        serializer = ManagedEmployeePasswordResetSerializer(
            data=request.data,
            context={'employee': employee},
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response({'detail': 'Employee password has been reset.'})


class ManagedEmployeeLoginAccessView(APIView):
    permission_classes = [CanManageEmployeeDirectory]

    @transaction.atomic
    def patch(self, request, pk):
        employee = get_managed_employee(pk, request.user)
        if employee.deleted_at is not None:
            raise PermissionDenied('Restore this employee before changing login access.')
        serializer = ManagedEmployeeLoginAccessSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        is_active = serializer.validated_data['is_active']
        if employee.user_id == request.user.pk and not is_active:
            raise PermissionDenied('You cannot disable your own login.')
        was_active = employee.user.is_active
        employee.user.is_active = is_active
        employee.user.save(update_fields=['is_active'])
        if was_active and not is_active:
            record_employee_management_event(
                employee,
                request.user,
                EmployeeManagementEvent.Action.DISABLED,
            )
        elif not was_active and is_active:
            record_employee_management_event(
                employee,
                request.user,
                EmployeeManagementEvent.Action.ENABLED,
            )
        return Response(
            EmployeeProfileSerializer(employee, context={'request': request}).data
        )


class ManagedEmployeeCreateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def post(self, request):
        role = user_role(request.user)
        can_manage_employee_dir = False
        try:
            can_manage_employee_dir = bool(
                request.user.employee_profile.can_manage_employee_directory
            )
        except EmployeeProfile.DoesNotExist:
            pass

        if (
            role not in (EmployeeProfile.Role.ADMIN, EmployeeProfile.Role.MANAGER)
            and not can_manage_employee_dir
        ):
            raise PermissionDenied('Only administrators, managers, and authorized staff can create accounts.')

        serializer = EmployeeCreationSerializer(
            data=request.data,
            context={'request': request},
        )
        serializer.is_valid(raise_exception=True)
        if (
            role != EmployeeProfile.Role.ADMIN
            and serializer.validated_data.get('can_manage_employee_directory')
        ):
            raise PermissionDenied(
                'Only administrators can grant employee management access.'
            )
        if (
            role != EmployeeProfile.Role.ADMIN
            and serializer.validated_data.get('can_manage_inventory')
        ):
            raise PermissionDenied(
                'Only administrators can grant inventory management access.'
            )
        if (
            role != EmployeeProfile.Role.ADMIN
            and serializer.validated_data.get('can_manage_sales')
        ):
            raise PermissionDenied(
                'Only administrators can grant sales management access.'
            )
        new_role = serializer.validated_data['role']
        if (
            role == EmployeeProfile.Role.MANAGER
            and new_role not in (
                EmployeeProfile.Role.EMPLOYEE,
                EmployeeProfile.Role.TEAM_LEADER,
            )
        ):
            raise PermissionDenied('Managers can create employees and team leaders only.')
        if (
            role not in (EmployeeProfile.Role.ADMIN, EmployeeProfile.Role.MANAGER)
            and can_manage_employee_dir
            and new_role != EmployeeProfile.Role.EMPLOYEE
        ):
            raise PermissionDenied('Staff with directory access can create employees only.')

        user = serializer.save()
        employee = EmployeeProfile.objects.select_related('created_by').get(user=user)
        if not employee.created_by and request.user.is_authenticated:
            employee.created_by = request.user
            employee.save(update_fields=['created_by'])
        record_employee_management_event(
            employee,
            request.user,
            EmployeeManagementEvent.Action.CREATED,
        )
        return Response(
            EmployeeProfileSerializer(employee, context={'request': request}).data,
            status=status.HTTP_201_CREATED,
        )
