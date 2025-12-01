(() => {
  const root = document.documentElement;
  const form = document.getElementById('baziForm');
  const resultCards = document.getElementById('resultCards');
  const adviceEl = document.getElementById('advice');
  const timezoneSelect = document.getElementById('timezone');

  // 光标聚光灯：更新 CSS 变量 --mx / --my
  window.addEventListener('mousemove', (e) => {
    root.style.setProperty('--mx', `${e.clientX}px`);
    root.style.setProperty('--my', `${e.clientY}px`);
  }, { passive: true });

  // 加载时区列表
  async function loadTimezones() {
    try {
      const response = await fetch('/api/timezones');
      const data = await response.json();
      
      if (data.success) {
        // 清空现有选项（保留默认选项）
        timezoneSelect.innerHTML = '<option value="UTC+8" selected>中国标准时间（UTC+8）</option>';
        
        // 添加所有时区选项
        data.timezones.forEach(tz => {
          const option = document.createElement('option');
          option.value = tz.value;
          option.textContent = tz.label;
          timezoneSelect.appendChild(option);
        });
      }
    } catch (error) {
      console.error('加载时区失败:', error);
    }
  }

  // 调用新的八字计算 API
  async function calculateBazi(year, month, day, hour, gender, timezone) {
    try {
      const response = await fetch('/api/calculate-bazi', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          year: year,
          month: month,
          day: day,
          hour: hour,
          gender: gender,
          timezone: timezone
        })
      });
      
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('八字计算错误:', error);
      return {
        success: false,
        error: '计算失败，请稍后重试'
      };
    }
  }

  // 获取 AI 解读
  async function getAIInterpretation(baziData, wuxingCounts, gender, model = 'gpt-4o-mini', language = 'zh') {
    try {
      const response = await fetch('/api/bazi-interpretation', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          bazi: baziData,
          wuxingCounts: wuxingCounts,
          gender: gender,
          model: model,
          language: language
        })
      });
      
      const data = await response.json();
      if (data.success) {
        return {
          interpretation: data.interpretation,
          model: data.model,
          language: data.language
        };
      } else {
        throw new Error(data.error || 'AI 解读失败');
      }
    } catch (error) {
      console.error('AI 解读错误:', error);
      return null;
    }
  }

  // 解析表单数据
  function parseForm() {
    const date = document.getElementById('birthDate').value;
    const time = document.getElementById('birthTime').value;
    const timezone = document.getElementById('timezone').value;
    const gender = document.getElementById('gender').value;
    const model = document.getElementById('model').value;
    
    if (!date || !time) return null;

    const [y, m, d] = date.split('-').map(s => parseInt(s, 10));
    const [hh, mm] = time.split(':').map(s => parseInt(s, 10));

    return {
      year: y,
      month: m,
      day: d,
      hour: hh,
      minute: mm,
      gender: gender,
      timezone: timezone,
      model: model
    };
  }

  // 渲染结果
  function render(baziData, wuxingCounts, aiInterpretation = null) {
    resultCards.innerHTML = '';
    adviceEl.textContent = '';

    // 八字卡片
    const card1 = document.createElement('div');
    card1.className = 'card';
    card1.innerHTML = `
      <h3>八字</h3>
      <div class="kv"><span class="k">年柱</span><span class="v">${baziData.yearPillar}</span></div>
      <div class="kv"><span class="k">月柱</span><span class="v">${baziData.monthPillar}</span></div>
      <div class="kv"><span class="k">日柱</span><span class="v">${baziData.dayPillar}</span></div>
      <div class="kv"><span class="k">时柱</span><span class="v">${baziData.hourPillar}</span></div>
    `;

    // 五行计数卡片
    const card2 = document.createElement('div');
    card2.className = 'card';
    card2.innerHTML = `
      <h3>五行计数</h3>
      <div class="kv"><span class="k">木</span><span class="v">${wuxingCounts['木'] || 0}</span></div>
      <div class="kv"><span class="k">火</span><span class="v">${wuxingCounts['火'] || 0}</span></div>
      <div class="kv"><span class="k">土</span><span class="v">${wuxingCounts['土'] || 0}</span></div>
      <div class="kv"><span class="k">金</span><span class="v">${wuxingCounts['金'] || 0}</span></div>
      <div class="kv"><span class="k">水</span><span class="v">${wuxingCounts['水'] || 0}</span></div>
    `;

    // 五行强弱卡片
    const card3 = document.createElement('div');
    card3.className = 'card';
    const fiveElements = baziData.fiveElements || {};
    card3.innerHTML = `
      <h3>五行强弱</h3>
      <div class="kv"><span class="k">木</span><span class="v">${fiveElements['木'] || '未知'}</span></div>
      <div class="kv"><span class="k">火</span><span class="v">${fiveElements['火'] || '未知'}</span></div>
      <div class="kv"><span class="k">土</span><span class="v">${fiveElements['土'] || '未知'}</span></div>
      <div class="kv"><span class="k">金</span><span class="v">${fiveElements['金'] || '未知'}</span></div>
      <div class="kv"><span class="k">水</span><span class="v">${fiveElements['水'] || '未知'}</span></div>
    `;

    resultCards.append(card1, card2, card3);

    // 显示 AI 解读或基础建议
    if (aiInterpretation) {
      const modelName = aiInterpretation.model === 'gpt-5' ? 'GPT-5（深度分析）' : 'GPT-4o Mini（快速分析）';
      adviceEl.innerHTML = `
        <h4 style="color:var(--accent); margin:0 0 8px">AI 智慧解读 - ${modelName}</h4>
        <div style="white-space: pre-line; line-height:1.6">${aiInterpretation.interpretation}</div>
      `;
    } else {
      adviceEl.textContent = '五行分析仅供参考，建议寻求专业命理师指导。';
    }
  }

  // 表单提交处理
  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    try {
      const formData = parseForm();
      if (!formData) {
        alert('请填写完整的出生信息');
        return;
      }

      // 显示加载状态
      resultCards.innerHTML = '<div class="card"><h3>计算中...</h3><p>正在分析您的八字...</p></div>';
      adviceEl.innerHTML = '<div style="color:var(--accent)">🔮 正在计算中...</div>';

      // 调用八字计算 API
      const baziResult = await calculateBazi(
        formData.year,
        formData.month,
        formData.day,
        formData.hour,
        formData.gender,
        formData.timezone
      );

      if (!baziResult.success) {
        throw new Error(baziResult.error);
      }

      const { data } = baziResult;
      
      // 先显示基础结果
      render(data, data.wuxingCounts);
      
      // 显示 AI 解读加载状态
      adviceEl.innerHTML = '<div style="color:var(--accent)">🔮 AI 正在解读中...</div>';
      
      // 获取 AI 解读
      const aiInterpretation = await getAIInterpretation(
        data,
        data.wuxingCounts,
        formData.gender,
        formData.model,
        'zh' // 默认中文
      );
      
      // 重新渲染，包含 AI 解读
      render(data, data.wuxingCounts, aiInterpretation);
      
    } catch (error) {
      console.error('计算错误:', error);
      resultCards.innerHTML = '';
      adviceEl.textContent = `计算失败：${error.message}`;
    }
  });

  // 重置按钮
  document.getElementById('resetBtn')?.addEventListener('click', () => {
    resultCards.innerHTML = '';
    adviceEl.textContent = '';
  });

  // 页面加载时初始化
  document.addEventListener('DOMContentLoaded', () => {
    loadTimezones();
  });
})();
