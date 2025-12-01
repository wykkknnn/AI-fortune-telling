const express = require('express');
const path = require('path');
const OpenAI = require('openai');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// OpenAI 配置
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

// 中间件
app.use(express.json());
app.use(express.static('.'));

// 时区偏移转换函数
function getTimezoneOffset(timezone) {
  const offsetMap = {
    'UTC-12': -12, 'UTC-11': -11, 'UTC-10': -10, 'UTC-9': -9, 'UTC-8': -8,
    'UTC-7': -7, 'UTC-6': -6, 'UTC-5': -5, 'UTC-4': -4, 'UTC-3': -3,
    'UTC-2': -2, 'UTC-1': -1, 'UTC+0': 0, 'UTC+1': 1, 'UTC+2': 2,
    'UTC+3': 3, 'UTC+4': 4, 'UTC+5': 5, 'UTC+6': 6, 'UTC+7': 7,
    'UTC+8': 8, 'UTC+9': 9, 'UTC+10': 10, 'UTC+11': 11, 'UTC+12': 12
  };
  return offsetMap[timezone] || 8; // 默认中国时区
}

// 八字计算函数（使用 lunar-javascript）
function calculateBazi(year, month, day, hour, gender, timezone) {
  try {
    // 动态导入 lunar-javascript
    const Lunar = require('lunar-javascript');
    
    // 获取时区偏移
    const timezoneOffset = getTimezoneOffset(timezone);
    
    // 将输入时间转换为中国时区（UTC+8）
    const inputDate = new Date(year, month - 1, day, hour, 0, 0);
    const utcTime = inputDate.getTime() - (timezoneOffset * 3600 * 1000);
    const chinaTime = new Date(utcTime + (8 * 3600 * 1000));
    
    const chinaYear = chinaTime.getUTCFullYear();
    const chinaMonth = chinaTime.getUTCMonth() + 1;
    const chinaDay = chinaTime.getUTCDate();
    const chinaHour = chinaTime.getUTCHours();
    
    // 使用 lunar-javascript 计算八字
    const lunar = Lunar.Lunar.fromYmdHms(chinaYear, chinaMonth, chinaDay, chinaHour, 0, 0);
    const eightChar = lunar.getEightChar();
    
    // 提取八字信息
    const yearGan = eightChar.getYearGan();
    const yearZhi = eightChar.getYearZhi();
    const monthGan = eightChar.getMonthGan();
    const monthZhi = eightChar.getMonthZhi();
    const dayGan = eightChar.getDayGan();
    const dayZhi = eightChar.getDayZhi();
    const timeGan = eightChar.getTimeGan();
    const timeZhi = eightChar.getTimeZhi();
    
    // 计算五行计数
    const ganWuxing = {
      '甲':'木','乙':'木','丙':'火','丁':'火','戊':'土',
      '己':'土','庚':'金','辛':'金','壬':'水','癸':'水'
    };
    const zhiWuxing = {
      '子':'水','丑':'土','寅':'木','卯':'木','辰':'土','巳':'火',
      '午':'火','未':'土','申':'金','酉':'金','戌':'土','亥':'水'
    };
    
    const wuxingCounts = { '木':0, '火':0, '土':0, '金':0, '水':0 };
    const allElements = [yearGan, yearZhi, monthGan, monthZhi, dayGan, dayZhi, timeGan, timeZhi];
    
    allElements.forEach(element => {
      const wuxing = ganWuxing[element] || zhiWuxing[element];
      if (wuxing) wuxingCounts[wuxing]++;
    });
    
    // 简单的五行强弱分析
    const fiveElements = {};
    Object.keys(wuxingCounts).forEach(element => {
      const count = wuxingCounts[element];
      if (count >= 3) fiveElements[element] = '强';
      else if (count >= 2) fiveElements[element] = '中';
      else if (count >= 1) fiveElements[element] = '弱';
      else fiveElements[element] = '缺';
    });
    
    return {
      success: true,
      data: {
        yearPillar: `${yearGan}${yearZhi}`,
        monthPillar: `${monthGan}${monthZhi}`,
        dayPillar: `${dayGan}${dayZhi}`,
        hourPillar: `${timeGan}${timeZhi}`,
        fiveElements: fiveElements,
        wuxingCounts: wuxingCounts,
        // 保留原始数据供 AI 解读使用
        yearGan, yearZhi, monthGan, monthZhi, dayGan, dayZhi, timeGan, timeZhi
      }
    };
  } catch (error) {
    console.error('八字计算错误:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

// 全球时区列表
const timezones = [
  { value: 'UTC-12', label: 'UTC-12 (Baker Island)' },
  { value: 'UTC-11', label: 'UTC-11 (American Samoa)' },
  { value: 'UTC-10', label: 'UTC-10 (Hawaii)' },
  { value: 'UTC-9', label: 'UTC-9 (Alaska)' },
  { value: 'UTC-8', label: 'UTC-8 (Pacific Time)' },
  { value: 'UTC-7', label: 'UTC-7 (Mountain Time)' },
  { value: 'UTC-6', label: 'UTC-6 (Central Time)' },
  { value: 'UTC-5', label: 'UTC-5 (Eastern Time)' },
  { value: 'UTC-4', label: 'UTC-4 (Atlantic Time)' },
  { value: 'UTC-3', label: 'UTC-3 (Brazil)' },
  { value: 'UTC-2', label: 'UTC-2 (Mid-Atlantic)' },
  { value: 'UTC-1', label: 'UTC-1 (Azores)' },
  { value: 'UTC+0', label: 'UTC+0 (Greenwich)' },
  { value: 'UTC+1', label: 'UTC+1 (Central European)' },
  { value: 'UTC+2', label: 'UTC+2 (Eastern European)' },
  { value: 'UTC+3', label: 'UTC+3 (Moscow)' },
  { value: 'UTC+4', label: 'UTC+4 (Gulf)' },
  { value: 'UTC+5', label: 'UTC+5 (Pakistan)' },
  { value: 'UTC+6', label: 'UTC+6 (Bangladesh)' },
  { value: 'UTC+7', label: 'UTC+7 (Thailand)' },
  { value: 'UTC+8', label: 'UTC+8 (China Standard Time)' },
  { value: 'UTC+9', label: 'UTC+9 (Japan)' },
  { value: 'UTC+10', label: 'UTC+10 (Australia Eastern)' },
  { value: 'UTC+11', label: 'UTC+11 (Solomon Islands)' },
  { value: 'UTC+12', label: 'UTC+12 (New Zealand)' }
];

// 获取时区列表 API
app.get('/api/timezones', (req, res) => {
  res.json({
    success: true,
    timezones: timezones
  });
});

// 八字计算 API
app.post('/api/calculate-bazi', (req, res) => {
  try {
    const { year, month, day, hour, gender, timezone } = req.body;
    
    if (!year || !month || !day || hour === undefined) {
      return res.status(400).json({
        success: false,
        error: '缺少必要的出生信息'
      });
    }
    
    const result = calculateBazi(year, month, day, hour, gender, timezone);
    res.json(result);
    
  } catch (error) {
    console.error('API 错误:', error);
    res.status(500).json({
      success: false,
      error: '服务器内部错误'
    });
  }
});

// 生成模拟解读（当 API 配额不足时使用）
function generateMockInterpretation(bazi, wuxingCounts, isEnglish, model) {
  const modelSuffix = model === 'gpt-5' ? '（深度分析）' : '（快速分析）';
  
  if (isEnglish) {
    return `**AI Wisdom Interpretation - ${modelSuffix}**

**Personality Traits**
Your BaZi chart reveals a complex and multifaceted personality. The elemental distribution suggests a natural balance between intuition and action, with a tendency toward thoughtful decision-making and creative expression.

**Elemental Balance Analysis**
Your chart shows a unique elemental composition that creates both opportunities and challenges. The dominant elements shape your core strengths, while the weaker elements represent areas for growth and development.

**Life Guidance**
Embrace your natural inclinations while consciously developing the elements that are less prominent in your chart. This balance will lead to greater harmony and fulfillment in all aspects of life.

**Career & Relationships**
Your elemental makeup suggests success in fields that require both analytical thinking and creative expression. In relationships, you bring depth and understanding, though you may need to work on communication and emotional expression.

**Health & Wellbeing**
Pay attention to the elements that are weaker in your chart, as they may indicate areas where you need to focus on physical and mental wellness. Regular practice of activities that strengthen these elements can improve your overall vitality.

*Note: This is a simulated interpretation for demonstration purposes.*`;
  } else {
    return `**AI 智慧解读 - ${modelSuffix}**

**性格特质**
您的八字格局展现出复杂而多面的性格特征。五行分布显示您在天性与行动之间有着自然的平衡，倾向于深思熟虑的决策和富有创意的表达。

**五行平衡分析**
您的命盘呈现出独特的五行组合，既创造了机遇也带来了挑战。主导的五行塑造了您的核心优势，而较弱的五行则代表了成长和发展的空间。

**人生指导**
拥抱您的自然倾向，同时有意识地发展命盘中较不突出的五行。这种平衡将为您生活的各个方面带来更大的和谐与满足。

**事业与感情**
您的五行构成表明，您适合需要分析思维和创意表达相结合的领域。在感情关系中，您带来深度和理解，但可能需要在沟通和情感表达方面多加努力。

**健康养生**
关注您命盘中较弱的五行，因为它们可能指示您需要关注身心健康的方向。定期练习能够强化这些五行的活动，可以改善您的整体活力。

*注：此为演示用的模拟解读。*`;
  }
}

// 生成八字解读的核心函数
async function generateInterpretation(baziResult, model = 'gpt-4o-mini') {
  try {
    const { bazi, wuxingCounts, gender = 'unknown', language = 'zh' } = baziResult;
    
    // 验证模型参数
    const validModels = ['gpt-4o-mini', 'gpt-5'];
    if (!validModels.includes(model)) {
      throw new Error(`不支持的模型: ${model}。支持的模型: ${validModels.join(', ')}`);
    }
    
    const isEnglish = language === 'en';
    const prompt = isEnglish ? 
      `Please provide a comprehensive and insightful interpretation based on the following BaZi information:

BaZi Four Pillars: ${bazi.yearGan}${bazi.yearZhi} ${bazi.monthGan}${bazi.monthZhi} ${bazi.dayGan}${bazi.dayZhi} ${bazi.timeGan}${bazi.timeZhi}

Five Elements Distribution:
- Wood (木): ${wuxingCounts['木']} elements
- Fire (火): ${wuxingCounts['火']} elements  
- Earth (土): ${wuxingCounts['土']} elements
- Metal (金): ${wuxingCounts['金']} elements
- Water (水): ${wuxingCounts['水']} elements

Please provide a detailed interpretation covering:
1. **Personality Traits** - Core characteristics and behavioral patterns
2. **Elemental Balance Analysis** - Strengths, weaknesses, and harmony
3. **Life Guidance** - Practical advice for personal growth and balance
4. **Career & Relationships** - Insights into professional and personal life
5. **Health & Wellbeing** - Elemental influences on physical and mental health

Requirements:
- Use mystical yet accessible language
- Avoid overly deterministic or superstitious statements
- Focus on personal empowerment and growth
- Provide actionable insights
- Maintain a positive and inspiring tone
- Keep each section concise but meaningful` :
      `请根据以下八字信息，提供全面而富有洞察力的解读：

八字四柱：${bazi.yearGan}${bazi.yearZhi} ${bazi.monthGan}${bazi.monthZhi} ${bazi.dayGan}${bazi.dayZhi} ${bazi.timeGan}${bazi.timeZhi}

五行分布：
- 木：${wuxingCounts['木']}个
- 火：${wuxingCounts['火']}个  
- 土：${wuxingCounts['土']}个
- 金：${wuxingCounts['金']}个
- 水：${wuxingCounts['水']}个

请从以下角度提供详细解读：
1. **性格特质** - 核心特征与行为模式
2. **五行平衡分析** - 强弱之势与和谐之道
3. **人生指导** - 个人成长与平衡的实用建议
4. **事业与感情** - 职业发展与人际关系的洞察
5. **健康养生** - 五行对身心健康的启示

要求：
- 语言神秘而通俗易懂
- 避免过于绝对或迷信的表述
- 重点强调个人成长与自我赋能
- 提供可操作的建议
- 保持积极正面的基调
- 每个部分简洁而有意义`;

    const systemPrompt = isEnglish ? 
      "You are a wise master of BaZi astrology with deep understanding of Chinese metaphysics and modern psychology. Your interpretations blend ancient wisdom with contemporary insights, helping people understand themselves better and navigate life with greater awareness. You speak with poetic elegance while remaining practical and empowering." :
      "你是一位精通八字命理的智者，深谙中华玄学与现代心理学。你的解读融合古老智慧与现代洞察，帮助人们更好地了解自己，以更大的觉知面对人生。你以诗意的优雅表达，同时保持实用性和赋能性。";

    // 检查 API 配额，如果超出则使用模拟解读
    let interpretation;
    try {
      const completion = await openai.chat.completions.create({
        model: model,
        messages: [
          {
            role: "system",
            content: systemPrompt
          },
          {
            role: "user",
            content: prompt
          }
        ],
        max_tokens: 800,
        temperature: 0.8,
        top_p: 0.9,
        frequency_penalty: 0.1,
        presence_penalty: 0.1
      });

      interpretation = completion.choices[0].message.content;
    } catch (apiError) {
      console.warn('OpenAI API 错误，使用模拟解读:', apiError.message);
      
      // 生成模拟解读
      interpretation = generateMockInterpretation(bazi, wuxingCounts, isEnglish, model);
    }
    
    return {
      success: true,
      interpretation: interpretation,
      model: model,
      language: language
    };

  } catch (error) {
    console.error('AI 解读生成错误:', error);
    return {
      success: false,
      error: error.message,
      model: model
    };
  }
}

// 八字解读 API
app.post('/api/bazi-interpretation', async (req, res) => {
  try {
    const { bazi, wuxingCounts, gender = 'unknown', language = 'zh', model = 'gpt-4o-mini' } = req.body;
    
    // 使用新的 generateInterpretation 函数
    const result = await generateInterpretation({
      bazi,
      wuxingCounts,
      gender,
      language
    }, model);
    
    if (result.success) {
      res.json({
        success: true,
        interpretation: result.interpretation,
        model: result.model,
        language: result.language
      });
    } else {
      // 如果 API 失败，直接返回模拟解读
      console.warn('API 失败，返回模拟解读:', result.error);
      const isEnglish = language === 'en';
      const mockInterpretation = generateMockInterpretation(bazi, wuxingCounts, isEnglish, model);
      
      res.json({
        success: true,
        interpretation: mockInterpretation,
        model: model,
        language: language,
        isMock: true
      });
    }

  } catch (error) {
    console.error('API 错误:', error);
    
    // 即使出错也返回模拟解读
    const { bazi, wuxingCounts, language = 'zh', model = 'gpt-4o-mini' } = req.body;
    const isEnglish = language === 'en';
    const mockInterpretation = generateMockInterpretation(bazi, wuxingCounts, isEnglish, model);
    
    res.json({
      success: true,
      interpretation: mockInterpretation,
      model: model,
      language: language,
      isMock: true
    });
  }
});

// 模型测试 API - 专门用于测试不同模型的解读效果
app.post('/api/test-models', async (req, res) => {
  try {
    const { bazi, wuxingCounts, gender = 'unknown', language = 'zh' } = req.body;
    
    if (!bazi || !wuxingCounts) {
      return res.status(400).json({
        success: false,
        error: '缺少八字数据'
      });
    }
    
    const models = ['gpt-4o-mini', 'gpt-5'];
    const results = {};
    
    // 并行测试两个模型
    const promises = models.map(async (model) => {
      try {
        const result = await generateInterpretation({
          bazi,
          wuxingCounts,
          gender,
          language
        }, model);
        return { model, result };
      } catch (error) {
        return { 
          model, 
          result: { 
            success: false, 
            error: error.message 
          } 
        };
      }
    });
    
    const modelResults = await Promise.all(promises);
    
    modelResults.forEach(({ model, result }) => {
      results[model] = result;
    });
    
    res.json({
      success: true,
      results: results,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('模型测试错误:', error);
    res.status(500).json({
      success: false,
      error: '模型测试失败'
    });
  }
});

// 启动服务器
app.listen(PORT, () => {
  console.log(`🚀 玄心八字服务器运行在 http://localhost:${PORT}`);
  console.log(`📱 主页: http://localhost:${PORT}/index.html`);
  console.log(`🔮 计算器: http://localhost:${PORT}/calc.html`);
});
