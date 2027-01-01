import JSZip from 'jszip';
import { ANDROID_CONFIG_FILES, SEPARATE_DRAWABLE_FILES } from '../data/androidConfigFiles';
import { ANDROID_KOTLIN_FILES } from '../data/androidKotlinFiles';
import { README_CONTENT } from '../data/apkGuideData';

export async function downloadAndroidProjectZip(): Promise<void> {
  const zip = new JSZip();
  const root = zip.folder('CarPlayLite');
  if (!root) return;

  const allFiles = [...ANDROID_CONFIG_FILES, ...ANDROID_KOTLIN_FILES];

  for (const file of allFiles) {
    // 略過展示用的文字目錄樹與合併版 drawable 預覽檔，ZIP 內改放獨立檔案
    if (file.id === 'structure' || file.id === 'drawables') {
      continue;
    }
    root.file(file.path, file.content);
  }

  for (const [path, xml] of Object.entries(SEPARATE_DRAWABLE_FILES)) {
    root.file(path, xml);
  }

  root.file('README.md', README_CONTENT);

  // 加上 gradle.properties 與基本 proguard-rules.pro 確保匯入順暢
  root.file(
    'gradle.properties',
    `org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8\nandroid.useAndroidX=true\nkotlin.code.style=official\n`
  );
  root.file('app/proguard-rules.pro', '# CarPlayLite ProGuard rules\n');

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'CarPlayLite-AndroidProject.zip';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
