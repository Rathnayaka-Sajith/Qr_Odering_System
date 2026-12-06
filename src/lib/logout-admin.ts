export async function logoutAdmin() {
  const response = await fetch('/api/admin/auth/logout', { method: 'POST' });
  if (response.ok) window.location.replace('/adminlogin');
  else window.alert('Sign out failed. Please try again.');
}
