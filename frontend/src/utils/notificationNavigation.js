export const getNotificationTarget = (notification, role = 'student') => {
  let url = notification?.actionUrl || notification?.link;
  if (!url) return null;

  if (role === 'student') {
    if (!url.startsWith('/student/')) {
      if (url.startsWith('/drives/') || url.startsWith('/applications/') || url.startsWith('/calendar/')) {
        url = `/student${url}`;
      }
    }

    const driveId = url.match(/^\/student\/drives\/([^/?#]+)/)?.[1];
    if (driveId) {
      return `/student/drives?openDrive=${encodeURIComponent(driveId)}`;
    }
  }

  return url;
};
