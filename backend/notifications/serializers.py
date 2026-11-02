from django.utils import timezone
from rest_framework import serializers
from .models import Notification


def format_time_ago(dt):
    if not dt:
        return ''
    now = timezone.now()
    diff = now - dt
    seconds = int(diff.total_seconds())
    if seconds < 60:
        return 'Just now'
    minutes = seconds // 60
    if minutes < 60:
        return f'{minutes}m ago'
    hours = minutes // 60
    if hours < 24:
        return f'{hours}h ago'
    days = hours // 24
    if days < 7:
        return f'{days}d ago'
    return dt.strftime('%d %b %Y')


class NotificationSerializer(serializers.ModelSerializer):
    sender_name = serializers.SerializerMethodField()
    sender_username = serializers.CharField(source='sender.username', read_only=True, default='')
    time_ago = serializers.SerializerMethodField()

    class Meta:
        model = Notification
        fields = (
            'id',
            'title',
            'message',
            'notification_type',
            'target_url',
            'is_read',
            'is_cleared',
            'created_at',
            'sender_name',
            'sender_username',
            'time_ago',
        )

    def get_sender_name(self, obj):
        if not obj.sender:
            return 'System'
        name = obj.sender.get_full_name().strip()
        return name if name else obj.sender.username

    def get_time_ago(self, obj):
        return format_time_ago(obj.created_at)
