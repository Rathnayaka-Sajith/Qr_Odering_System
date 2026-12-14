export function tableQrImageUrl(menuUrl: string, size: number) {
  const params = new URLSearchParams({
    size: `${size}x${size}`,
    format: 'png',
    qzone: '4',
    data: menuUrl,
  });
  return `https://api.qrserver.com/v1/create-qr-code/?${params}`;
}

export async function downloadTableQr(menuUrl: string, tableName: string) {
  if (!menuUrl.trim()) throw new Error('This table does not have a QR link.');
  const response = await fetch(tableQrImageUrl(menuUrl, 600), {
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok || !response.headers.get('Content-Type')?.startsWith('image/png')) {
    throw new Error('Could not download the QR image. Try again.');
  }
  const blob = await response.blob();
  if (!blob.size) throw new Error('Could not download the QR image. Try again.');

  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const name = tableName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  link.href = objectUrl;
  link.download = `${name || 'table'}-qr.png`;
  document.body.append(link);
  try {
    link.click();
  } finally {
    link.remove();
    // Allow the browser to begin reading the image before freeing it.
    setTimeout(() => URL.revokeObjectURL(objectUrl), 30000);
  }
}
