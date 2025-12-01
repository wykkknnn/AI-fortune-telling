(() => {
  const root = document.documentElement;
  const form = document.getElementById('baziForm');
  const resultCards = document.getElementById('resultCards');
  const adviceEl = document.getElementById('advice');

  // 光标聚光灯：更新 CSS 变量 --mx / --my
  window.addEventListener('mousemove', (e) => {
    root.style.setProperty('--mx', `${e.clientX}px`);
    root.style.setProperty('--my', `${e.clientY}px`);
  }, { passive: true });

  // wu xing mapping
  const TIAN_GAN = ['甲','乙','丙','丁','戊','己','庚','辛','壬','癸'];
  const DI_ZHI = ['子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥'];
  const WU_XING = ['木','火','土','金','水'];
  const GAN_WUXING = {
    '甲':'木','乙':'木','丙':'火','丁':'火','戊':'土',
    '己':'土','庚':'金','辛':'金','壬':'水','癸':'水'
  };
  const ZHI_WUXING = {
    '子':'水','丑':'土','寅':'木','卯':'木','辰':'土','巳':'火',
    '午':'火','未':'土','申':'金','酉':'金','戌':'土','亥':'水'
  };

  function parseForm() {
    const date = (document.getElementById('birthDate')).value;
    const time = (document.getElementById('birthTime')).value;
    const tz = parseInt((document.getElementById('timezone')).value, 10);
    if (!date || !time || Number.isNaN(tz)) return null;

    const [y, m, d] = date.split('-').map((s) => parseInt(s, 10));
    const [hh, mm] = time.split(':').map((s) => parseInt(s, 10));

    // 将本地输入视为所选时区的时间，转换为 UTC 再到中国时区
    const inputAsUTC = Date.UTC(y, m - 1, d, hh - tz, mm, 0);
    const dateInCST = new Date(inputAsUTC + 8 * 3600 * 1000);
    return {
      y: dateInCST.getUTCFullYear(),
      m: dateInCST.getUTCMonth() + 1,
      d: dateInCST.getUTCDate(),
      hh: dateInCST.getUTCHours(),
      mm: dateInCST.getUTCMinutes(),
      originalTZ: tz,
    };
  }

  function eightCharFromGregorian({ y, m, d, hh, mm }) {
    if (!window.Lunar) throw new Error('lunar-javascript 未加载');
    const lunar = window.Lunar.Lunar.fromYmdHms(y, m, d, hh, mm, 0);
    const ec = lunar.getEightChar();
    return {
      yearGan: ec.getYearGan(),
      yearZhi: ec.getYearZhi(),
      monthGan: ec.getMonthGan(),
      monthZhi: ec.getMonthZhi(),
      dayGan: ec.getDayGan(),
      dayZhi: ec.getDayZhi(),
      timeGan: ec.getTimeGan(),
      timeZhi: ec.getTimeZhi(),
    };
  }

  function countWuXing(ec) {
    const list = [ec.yearGan, ec.yearZhi, ec.monthGan, ec.monthZhi, ec.dayGan, ec.dayZhi, ec.timeGan, ec.timeZhi];
    const counts = { '木':0, '火':0, '土':0, '金':0, '水':0 };
    list.forEach((sym) => {
      const w = GAN_WUXING[sym] || ZHI_WUXING[sym];
      if (w) counts[w] += 1;
    });
    return counts;
  }

  function inferAdvice(wuxingCounts) {
    const entries = Object.entries(wuxingCounts);
    entries.sort((a,b) => b[1] - a[1]);
    const most = entries[0];
    const least = entries[entries.length - 1];
    const tips = [];
    tips.push(`偏旺：${most[0]}（${most[1]}）`);
    tips.push(`偏弱：${least[0]}（${least[1]}）`);
    return `五行均衡仅作参考。若某行偏弱，可在起居、颜色或物像中适度取其气，例如偏弱之行的代表色与材质。`;
  }

  async function getAIInterpretation(ec, wuxingCounts, gender) {
    try {
      const response = await fetch('/api/bazi-interpretation', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          bazi: ec,
          wuxingCounts: wuxingCounts,
          gender: gender
        })
      });
      
      const data = await response.json();
      if (data.success) {
        return data.interpretation;
      } else {
        throw new Error(data.error || 'AI 解读失败');
      }
    } catch (error) {
      console.error('AI 解读错误:', error);
      return null;
    }
  }

  function render(ec, wuxingCounts, aiInterpretation = null) {
    resultCards.innerHTML = '';
    adviceEl.textContent = '';

    const card1 = document.createElement('div');
    card1.className = 'card';
    card1.innerHTML = `
      <h3>八字</h3>
      <div class="kv"><span class="k">年柱</span><span class="v">${ec.yearGan}${ec.yearZhi}</span></div>
      <div class="kv"><span class="k">月柱</span><span class="v">${ec.monthGan}${ec.monthZhi}</span></div>
      <div class="kv"><span class="k">日柱</span><span class="v">${ec.dayGan}${ec.dayZhi}</span></div>
      <div class="kv"><span class="k">时柱</span><span class="v">${ec.timeGan}${ec.timeZhi}</span></div>
    `;

    const card2 = document.createElement('div');
    card2.className = 'card';
    card2.innerHTML = `
      <h3>五行计数</h3>
      ${WU_XING.map((w) => `<div class="kv"><span class="k">${w}</span><span class="v">${wuxingCounts[w]}</span></div>`).join('')}
    `;

    const card3 = document.createElement('div');
    card3.className = 'card';
    const maxW = Object.entries(wuxingCounts).sort((a,b)=>b[1]-a[1])[0][0];
    const colorMap = { '木':'#a6e3a1', '火':'#f38ba8', '土':'#e0c080', '金':'#c8d3f5', '水':'#89dceb' };
    card3.style.borderColor = 'rgba(122,162,247,.35)';
    card3.innerHTML = `
      <h3>直观图示</h3>
      <div style="display:flex; gap:6px; align-items:flex-end; height:96px;">
        ${WU_XING.map((w) => {
          const h = 12 + wuxingCounts[w] * 16;
          return `<div title="${w}" style="flex:1; background:linear-gradient(180deg, ${colorMap[w]}55, ${colorMap[w]}22); border:1px solid ${colorMap[w]}55; height:${h}px; border-radius:8px"></div>`;
        }).join('')}
      </div>
    `;

    resultCards.append(card1, card2, card3);

    // 显示 AI 解读或基础建议
    if (aiInterpretation) {
      adviceEl.innerHTML = `
        <h4 style="color:var(--accent); margin:0 0 8px">AI 智慧解读</h4>
        <div style="white-space: pre-line; line-height:1.6">${aiInterpretation}</div>
      `;
    } else {
      adviceEl.textContent = inferAdvice(wuxingCounts);
    }
  }

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try{
      const parsed = parseForm();
      if (!parsed) return;
      
      const ec = eightCharFromGregorian(parsed);
      const counts = countWuXing(ec);
      const gender = document.getElementById('gender').value;
      
      // 先显示基础结果
      render(ec, counts);
      
      // 显示加载状态
      adviceEl.innerHTML = '<div style="color:var(--accent)">🔮 AI 正在解读中...</div>';
      
      // 获取 AI 解读
      const aiInterpretation = await getAIInterpretation(ec, counts, gender);
      
      // 重新渲染，包含 AI 解读
      render(ec, counts, aiInterpretation);
      
    }catch(err){
      console.error(err);
      resultCards.innerHTML = '';
      adviceEl.textContent = '计算失败，请检查输入或稍后重试。';
    }
  });

  document.getElementById('resetBtn')?.addEventListener('click', () => {
    resultCards.innerHTML = '';
    adviceEl.textContent = '';
  });
})();



