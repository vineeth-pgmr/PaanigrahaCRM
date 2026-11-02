from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework import status
from rest_framework.test import APIClient

from .models import Notification
from .services import send_notification

User = get_user_model()


class NotificationTests(TestCase):
    def setUp(self):
        self.user1 = User.objects.create_user(username='user1', password='password123')
        self.user2 = User.objects.create_user(username='user2', password='password123')
        self.client = APIClient()

    def test_send_notification(self):
        notif = send_notification(
            recipient=self.user1,
            sender=self.user2,
            title='Test Title',
            message='Test Message',
            notification_type=Notification.NotificationType.LEAVE_APPLIED,
            target_url='leave-management',
        )
        self.assertIsNotNone(notif)
        self.assertEqual(notif.recipient, self.user1)
        self.assertEqual(notif.sender, self.user2)
        self.assertFalse(notif.is_read)
        self.assertFalse(notif.is_cleared)

    def test_notification_list_and_unread_count(self):
        send_notification(self.user1, 'Notif 1', 'Msg 1')
        send_notification(self.user1, 'Notif 2', 'Msg 2')
        self.client.force_authenticate(user=self.user1)
        response = self.client.get('/api/notifications/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['unread_count'], 2)
        self.assertEqual(len(response.data['results']), 2)

    def test_mark_as_read(self):
        notif = send_notification(self.user1, 'Notif 1', 'Msg 1')
        self.client.force_authenticate(user=self.user1)
        response = self.client.post(f'/api/notifications/{notif.id}/mark-read/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        notif.refresh_from_db()
        self.assertTrue(notif.is_read)

    def test_mark_all_read(self):
        send_notification(self.user1, 'Notif 1', 'Msg 1')
        send_notification(self.user1, 'Notif 2', 'Msg 2')
        self.client.force_authenticate(user=self.user1)
        response = self.client.post('/api/notifications/mark-all-read/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(Notification.objects.filter(recipient=self.user1, is_read=False).count(), 0)

    def test_clear_notification(self):
        notif = send_notification(self.user1, 'Notif 1', 'Msg 1')
        self.client.force_authenticate(user=self.user1)
        response = self.client.post(f'/api/notifications/{notif.id}/clear/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        notif.refresh_from_db()
        self.assertTrue(notif.is_cleared)
