/**
 * 从 cc-connect 终端输出中提取二维码数据
 *
 * cc-connect weixin setup 可能在终端输出：
 * 1. ASCII 二维码 — 包含 "█" 或 "▀" 等 block 字符组
 * 2. 二维码 URL — 如 https://api.qrserver.com/... 或直接的数据 URL
 * 3. 纯文本 URL — 扫码链接
 */

/**
 * 尝试从输出中提取二维码数据
 * @param {string} output - 终端输出文本
 * @returns {Object|null} - { type: 'url'|'ascii', data: string } 或 null
 */
function getQRCodeData(output) {
  // 策略 1: 查找二维码图片 URL
  const urlPatterns = [
    /https?:\/\/[^\s]*qr[^\s]*/gi,
    /https?:\/\/[^\s]*qrcode[^\s]*/gi,
    /https?:\/\/api\.qrserver[^\s]*/gi,
    /https?:\/\/[^\s]*chart\.googleapis[^\s]*qr[^\s]*/gi,
    /https?:\/\/[^\s]*quickchart\.io[^\s]*qr[^\s]*/gi,
  ];

  for (const pattern of urlPatterns) {
    const match = output.match(pattern);
    if (match) {
      return { type: 'url', data: match[0] };
    }
  }

  // 策略 2: 检测 ASCII 二维码块（包含大量 block 字符的行）
  const lines = output.split('\n');
  const blockLines = lines.filter(line => {
    const blockChars = (line.match(/[▀-▟█▀▄▌▐■●◆▲▼►◄]/g) || []).length;
    return blockChars > 10;
  });

  if (blockLines.length >= 5) {
    return { type: 'ascii', data: blockLines.join('\n') };
  }

  // 策略 3: 查找任何看起来像扫码 URL 的内容
  const wechatUrlMatch = output.match(/https?:\/\/[^\s]*(weixin|wechat|wx)[^\s]*/gi);
  if (wechatUrlMatch) {
    return { type: 'url', data: wechatUrlMatch[0] };
  }

  // 策略 4: 查找 base64 编码的图片数据
  const base64Match = output.match(/data:image\/[^;]+;base64,[A-Za-z0-9+/=]{50,}/);
  if (base64Match) {
    return { type: 'base64', data: base64Match[0] };
  }

  return null;
}

/**
 * 检查输出是否表明二维码已生成完成
 */
function isQRCodeReady(output) {
  const indicators = [
    '扫描二维码',
    'scan the QR code',
    '扫码',
    'QR code',
    'qrcode',
    '请使用微信',
    'Use WeChat',
  ];
  return indicators.some(ind => output.toLowerCase().includes(ind.toLowerCase()));
}

module.exports = { getQRCodeData, isQRCodeReady };
