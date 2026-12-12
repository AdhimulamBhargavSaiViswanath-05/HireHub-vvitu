export const getNotificationTarget = (notification, role = 'student') => {
  let url = notification?.actionUrl || notification?.link;
  if (!url) return null;

  if (role === 'student') {
    const category = String(notification?.category || '').toLowerCase();
    const driveIdFromUrl = url.match(/^\/(?:student\/)?drives\/([^/?#]+)/)?.[1];
    const driveId = category === 'drive'
      ? notification?.relatedId || driveIdFromUrl
      : driveIdFromUrl;

    if (driveId) {
      return `/student/drives?openDrive=${encodeURIComponent(String(driveId))}`;
    }

    if (!url.startsWith('/student/')) {
      if (url.startsWith('/drives/') || url.startsWith('/applications/') || url.startsWith('/calendar/')) {
        url = `/student${url}`;
      }
    }
  }

  return url;
};
