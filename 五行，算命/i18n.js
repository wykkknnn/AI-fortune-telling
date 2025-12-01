// 多语言支持
const translations = {
  en: {
    mainTitle: "BaZi · The Four Pillars",
    mainTagline: "Ancient insights, modern clarity.",
    heroTitle: "Reveal Your Elemental Balance",
    heroDescription: "BaZi maps your birth moment to the Five Elements — Wood, Fire, Earth, Metal, and Water — unveiling tendencies and rhythms in life. Begin with a quick, privacy-friendly analysis.",
    startBtn: "Start Your Reading",
    learnBtn: "Learn more",
    aboutTitle: "What is BaZi?",
    pillarsTitle: "Four Pillars",
    pillarsDesc: "Year, Month, Day, Hour — each a stem-branch pair forming your natal pattern.",
    elementsTitle: "Five Elements",
    elementsDesc: "A simple view of elemental strengths to sense balance and tendencies.",
    privacyTitle: "Private & Fast",
    privacyDesc: "Runs locally in your browser. No sign-up. No data leaves your device.",
    footerText: "For cultural reference only. Go to Calculator →"
  },
  zh: {
    mainTitle: "玄心 · 八字五行",
    mainTagline: "以时入象，以象观心",
    heroTitle: "揭示您的五行平衡",
    heroDescription: "八字将您的出生时刻映射到五行——木、火、土、金、水——揭示生活中的倾向与节奏。开始一次快速、隐私友好的分析。",
    startBtn: "开始您的解读",
    learnBtn: "了解更多",
    aboutTitle: "什么是八字？",
    pillarsTitle: "四柱",
    pillarsDesc: "年、月、日、时——每个都是天干地支对，形成您的命盘格局。",
    elementsTitle: "五行",
    elementsDesc: "五行力量的简单视图，感知平衡与倾向。",
    privacyTitle: "私密且快速",
    privacyDesc: "在您的浏览器中本地运行。无需注册。数据不会离开您的设备。",
    footerText: "仅供文化参考。前往计算器 →"
  }
};

let currentLanguage = 'en';

function switchLanguage(lang) {
  currentLanguage = lang;
  
  // 更新所有文本元素
  Object.keys(translations[lang]).forEach(key => {
    const element = document.getElementById(key);
    if (element) {
      element.textContent = translations[lang][key];
    }
  });
  
  // 更新语言按钮状态
  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.classList.remove('active');
  });
  document.querySelector(`[data-lang="${lang}"]`).classList.add('active');
  
  // 保存语言偏好
  localStorage.setItem('preferredLanguage', lang);
}

// 初始化语言
document.addEventListener('DOMContentLoaded', () => {
  const savedLang = localStorage.getItem('preferredLanguage') || 'en';
  switchLanguage(savedLang);
  
  // 绑定语言切换事件
  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const lang = btn.getAttribute('data-lang');
      switchLanguage(lang);
    });
  });
});

// 导出当前语言供其他脚本使用
window.getCurrentLanguage = () => currentLanguage;
