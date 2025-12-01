const Lunar = require('lunar-javascript');

// 天干地支映射表
const heavenlyStems = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const earthlyBranches = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];

// 天干五行映射
const stemWuXing = {
  '甲': '木', '乙': '木', '丙': '火', '丁': '火', '戊': '土',
  '己': '土', '庚': '金', '辛': '金', '壬': '水', '癸': '水'
};

// 地支五行映射
const branchWuXing = {
  '子': '水', '丑': '土', '寅': '木', '卯': '木', '辰': '土', '巳': '火',
  '午': '火', '未': '土', '申': '金', '酉': '金', '戌': '土', '亥': '水'
};

/**
 * 解析四柱字符串
 * @param {string} pillarStr - 四柱字符串，如"庚午"
 * @returns {Object} 解析后的四柱信息
 */
function parsePillarString(pillarStr) {
  if (pillarStr.length !== 2) {
    throw new Error(`无效的四柱字符串: ${pillarStr}`);
  }
  
  const stem = pillarStr[0];
  const branch = pillarStr[1];
  
  return {
    stem: stem,
    branch: branch,
    stemName: stem,
    branchName: branch,
    stemWuXing: stemWuXing[stem] || '未知',
    branchWuXing: branchWuXing[branch] || '未知',
    stemYinYang: (heavenlyStems.indexOf(stem) + 1) % 2 === 0 ? '阴' : '阳',
    branchYinYang: (earthlyBranches.indexOf(branch) + 1) % 2 === 0 ? '阴' : '阳'
  };
}

/**
 * 五行分析函数
 * @param {Array} pillars - 四柱数组
 * @returns {Object} 五行分析结果
 */
function analyzeFiveElements(pillars) {
  const elements = {
    '木': 0,
    '火': 0,
    '土': 0,
    '金': 0,
    '水': 0
  };
  
  // 统计各柱的五行
  pillars.forEach(pillar => {
    elements[pillar.stemWuXing]++;
    elements[pillar.branchWuXing]++;
  });
  
  // 找出最旺和最弱的五行
  const sortedElements = Object.entries(elements).sort((a, b) => b[1] - a[1]);
  
  return {
    distribution: elements,
    strongest: sortedElements[0][0],
    weakest: sortedElements[sortedElements.length - 1][0],
    balance: sortedElements[0][1] - sortedElements[sortedElements.length - 1][1]
  };
}

/**
 * 计算命卦
 * @param {number} year - 年份
 * @param {string} gender - 性别
 * @returns {Object} 命卦信息
 */
function calculateLifeGua(year, gender) {
  // 简化的命卦计算（基于出生年份和性别）
  const yearSum = year.toString().split('').reduce((sum, digit) => sum + parseInt(digit), 0);
  const reducedSum = yearSum > 9 ? yearSum.toString().split('').reduce((sum, digit) => sum + parseInt(digit), 0) : yearSum;
  
  let gua;
  if (gender === 'male') {
    gua = 11 - reducedSum;
    if (gua > 9) gua = gua - 9;
    if (gua === 5) gua = 2; // 男性命卦5用2代替
  } else {
    gua = reducedSum + 4;
    if (gua > 9) gua = gua - 9;
    if (gua === 5) gua = 8; // 女性命卦5用8代替
  }
  
  const guaNames = {
    1: '坎卦', 2: '坤卦', 3: '震卦', 4: '巽卦',
    5: '中宫', 6: '乾卦', 7: '兑卦', 8: '艮卦', 9: '离卦'
  };
  
  return {
    number: gua,
    name: guaNames[gua],
    gender: gender
  };
}

/**
 * 八字计算函数
 * @param {number} year - 年份
 * @param {number} month - 月份 (1-12)
 * @param {number} day - 日期 (1-31)
 * @param {number} hour - 小时 (0-23)
 * @param {string} gender - 性别 ('male' 或 'female')
 * @param {string} timezone - 时区 (可选，默认为 'UTC+8')
 * @returns {Object} 八字分析结果
 */
function calculateBazi(year, month, day, hour, gender, timezone = 'UTC+8') {
  try {
    // 验证输入参数
    if (!year || !month || !day || hour === undefined) {
      throw new Error('缺少必要的参数: year, month, day, hour');
    }
    
    if (!['male', 'female'].includes(gender)) {
      throw new Error('性别必须是 "male" 或 "female"');
    }
    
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
    
    // 获取四柱信息（字符串格式）
    const yearPillarStr = eightChar.getYear();
    const monthPillarStr = eightChar.getMonth();
    const dayPillarStr = eightChar.getDay();
    const hourPillarStr = eightChar.getTime();
    
    // 解析四柱字符串
    const yearPillar = parsePillarString(yearPillarStr);
    const monthPillar = parsePillarString(monthPillarStr);
    const dayPillar = parsePillarString(dayPillarStr);
    const hourPillar = parsePillarString(hourPillarStr);
    
    // 计算五行分析
    const fiveElements = analyzeFiveElements([yearPillar, monthPillar, dayPillar, hourPillar]);
    
    // 计算命卦
    const lifeGua = calculateLifeGua(chinaYear, gender);
    
    // 格式化结果
    const result = {
      success: true,
      input: {
        year: chinaYear,
        month: chinaMonth,
        day: chinaDay,
        hour: chinaHour,
        gender: gender,
        timezone: 'UTC+8'
      },
      bazi: {
        // 四柱
        pillars: {
          year: yearPillar,
          month: monthPillar,
          day: dayPillar,
          hour: hourPillar
        },
        // 日主
        dayMaster: {
          stem: dayPillar.stem,
          name: dayPillar.stemName,
          wuXing: dayPillar.stemWuXing,
          yinYang: dayPillar.stemYinYang
        },
        // 五行分析
        fiveElements: fiveElements,
        // 命卦
        lifeGua: lifeGua
      },
      // 八字字符串表示
      baziString: `${yearPillarStr}年${monthPillarStr}月${dayPillarStr}日${hourPillarStr}时`
    };
    
    return result;
    
  } catch (error) {
    return {
      success: false,
      error: error.message,
      input: {
        year,
        month,
        day,
        hour,
        gender,
        timezone
      }
    };
  }
}

/**
 * 获取八字四柱信息
 * @param {number} year - 年份
 * @param {number} month - 月份
 * @param {number} day - 日期
 * @param {number} hour - 小时
 * @param {string} gender - 性别
 * @returns {Object} 四柱信息
 */
function getBaziPillars(year, month, day, hour, gender) {
  const result = calculateBazi(year, month, day, hour, gender);
  if (result.success) {
    return result.bazi.pillars;
  }
  return null;
}

/**
 * 获取五行分析
 * @param {number} year - 年份
 * @param {number} month - 月份
 * @param {number} day - 日期
 * @param {number} hour - 小时
 * @param {string} gender - 性别
 * @returns {Object} 五行分析结果
 */
function getFiveElementsAnalysis(year, month, day, hour, gender) {
  const result = calculateBazi(year, month, day, hour, gender);
  if (result.success) {
    return result.bazi.fiveFactors;
  }
  return null;
}

/**
 * 获取命卦信息
 * @param {number} year - 年份
 * @param {number} month - 月份
 * @param {number} day - 日期
 * @param {number} hour - 小时
 * @param {string} gender - 性别
 * @returns {Object} 命卦信息
 */
function getLifeGua(year, month, day, hour, gender) {
  const result = calculateBazi(year, month, day, hour, gender);
  if (result.success) {
    return result.bazi.lifeGua;
  }
  return null;
}

module.exports = {
  calculateBazi,
  getBaziPillars,
  getFiveElementsAnalysis,
  getLifeGua
};
