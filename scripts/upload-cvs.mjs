import { readFile } from 'node:fs/promises';
import { put } from '@vercel/blob';

const token = process.env.BLOB_READ_WRITE_TOKEN;
if (!token) {
  console.error('BLOB_READ_WRITE_TOKEN is missing. Run `vercel env pull .env.local` first.');
  process.exit(1);
}

for (const lang of ['es', 'en']) {
  const file = `CVs/CV_Mateo_Serafini_Product_Engineer_${lang.toUpperCase()}.pdf`;
  const body = await readFile(file);
  const blob = await put(`cv/${lang}.pdf`, body, {
    access: 'private',
    contentType: 'application/pdf',
    addRandomSuffix: false,
    allowOverwrite: true,
    token,
  });
  console.log(`${blob.pathname} (${body.length} bytes)`);
}
