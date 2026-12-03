import type { ImageMetadata } from 'astro';
import capture from '~/assets/images/capture-wide.png';
import annotation from '~/assets/images/readme/03-annotation-redaction.png';
import scrolling from '~/assets/images/longshot-wide.png';
import pin from '~/assets/images/pin-wide.png';
import recording from '~/assets/images/recording-wide.png';
import text from '~/assets/images/readme/04-ocr-translation.png';
import ai from '~/assets/images/readme/05-ai-cutout.png';

const pair = (en: string, zh: string) => ({ en, 'zh-cn': zh });

export const homeCopy = {
  title: pair('Screenshots, annotation and screen recording', '截图、标注与录屏'),
  description: pair(
    'Capture a window, an area or a scrolling page. Add annotations, pin a reference to your desktop, or record your screen with Shotera for Windows.',
    '用 Shotera 截取窗口、选区或长页面，直接标注重点。也可以把截图贴在桌面，或录下完整操作。'
  ),
  platform: pair('Screenshot tool for Windows', 'Windows 截图工具'),
  heading: pair('Take a shot.', '截取画面，'),
  accent: pair('Mark it up.', '标清细节。'),
  intro: pair(
    'Capture a region or window and annotate it on the spot. Use scrolling capture for long pages, or record the steps you need to share.',
    '选中区域或窗口，截图后直接标注。遇到长页面可以用长截图，操作步骤也可以录下来分享。'
  ),
  recommendation: pair('The next generation of Shotera', 'Shotera 的下一代截图工具'),
  learnSnipArc: pair('Learn about SnipArc', '了解 SnipArc'),
  installer: pair('Installer (.exe)', '安装版（.exe）'),
  explore: pair('Explore features', '查看功能'),
  preview: pair('Shotera screenshot and annotation preview', 'Shotera 截图与标注界面示意'),
  compare: pair('Compare Lite and Standard', '对比 Lite 版与标准版'),
  features: pair('What you can do with Shotera', '用 Shotera 可以做什么'),
  featureIntro: pair(
    'Document a full page, show a sequence of steps, or pull the text out of a screenshot.',
    '把整页内容截下来，把操作过程录下来，也可以提取截图中的文字。'
  ),
  getShotera: pair('Get Shotera for Windows', '获取 Shotera Windows 版'),
  downloadLead: pair(
    'Start with Standard for the full toolkit, or choose Lite for everyday screenshots and annotation.',
    '标准版包含完整功能。日常截图和标注可以选 Lite 版。'
  ),
  otherFormats: pair('Other formats and editions', '其他格式和版本'),
  portable: pair('Portable (.7z)', '便携版（.7z）'),
  store: pair('Microsoft Store', 'Microsoft Store'),
  allReleases: pair('All GitHub releases', '全部 GitHub 发布版本'),
  githubDownloads: pair('GitHub asset downloads', 'GitHub 发布资产下载'),
  downloadScope: pair(
    'Total downloads of Shotera GitHub release assets, including updater files. Microsoft Store downloads are excluded.',
    '统计 Shotera 在 GitHub 发布的所有资产下载量，包含更新器文件，不含 Microsoft Store 下载。'
  ),
};

interface Feature {
  id: string;
  icon: string;
  image: ImageMetadata;
  tone: string;
  title: ReturnType<typeof pair>;
  summary: ReturnType<typeof pair>;
  tags?: ReturnType<typeof pair>[];
  modes?: ReturnType<typeof pair>;
}

export const features: Feature[] = [
  {
    id: 'capture',
    icon: 'tabler:screenshot',
    image: annotation,
    tone: 'paper',
    title: pair('Screenshot and annotation', '截图与标注'),
    summary: pair(
      'Capture a region, a window, or the whole screen. Use arrows and step numbers to guide the reader, or apply mosaic to sensitive details.',
      '截取选区、窗口或全屏。用箭头和序号标注引导读者，用马赛克遮住敏感细节。'
    ),
    tags: [pair('Arrows', '箭头'), pair('Step numbers', '序号标注'), pair('Mosaic', '马赛克')],
    modes: pair(
      'Choose Elegant to copy the selection straight away, or Live annotate to open the annotation tools after capture.',
      '可选优雅简洁模式自动复制选区，或选所见即所得模式，在截图后打开标注工具。'
    ),
  },
  {
    id: 'long',
    icon: 'tabler:arrows-vertical',
    image: scrolling,
    tone: 'violet',
    title: pair('Scrolling capture', '长截图'),
    summary: pair(
      'Save a full article, settings page, or conversation as one image. Preview the stitched result as you scroll.',
      '把一整篇文章、设置页面或聊天记录保存为一张图，滚动时实时查看拼接结果。'
    ),
  },
  {
    id: 'record',
    icon: 'tabler:video',
    image: recording,
    tone: 'rose',
    title: pair('Recording & GIF', '录屏 & GIF'),
    summary: pair(
      'Record a tutorial or reproduce an issue. Export an MP4 for playback or a GIF for docs and chat.',
      '录制教程或复现问题，导出 MP4 供播放，或将 GIF 放进文档和聊天。'
    ),
  },
  {
    id: 'pin',
    icon: 'tabler:pin',
    image: pin,
    tone: 'blue',
    title: pair('Pin to Desktop', '贴图'),
    summary: pair(
      'Keep a screenshot visible above other windows while you compare designs or follow a reference.',
      '把截图置顶显示，在切换窗口时也能继续对照设计稿或参考资料。'
    ),
  },
  {
    id: 'text',
    icon: 'tabler:text-recognition',
    image: text,
    tone: 'violet',
    title: pair('Offline OCR and image translation', '离线 OCR 与图片翻译'),
    summary: pair(
      'Extract copyable text on your device with Offline OCR. Image translation sends the image to the selected online translation service.',
      '用离线 OCR 在本机提取可复制的文字。使用图片翻译时，图像会发送至所选的在线翻译服务。'
    ),
  },
  {
    id: 'ai',
    icon: 'tabler:wand',
    image: ai,
    tone: 'green',
    title: pair('AI cutout & eraser', 'AI 抠图与 AI 擦图'),
    summary: pair(
      'Remove a background with AI cutout or brush away distractions with AI eraser. Both features process the image locally.',
      '用 AI 抠图去除背景，或用 AI 擦图涂掉干扰元素。两项功能均在本机处理图像。'
    ),
  },
];

export const heroImage = capture;
