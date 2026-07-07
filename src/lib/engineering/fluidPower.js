(function (globalScope) {
  const unitConversion = typeof require === 'function'
    ? require('./unitConversion')
    : globalScope.EngineeringUnitConversion;

  const HP_PER_KW = 1.341022;
  const WATER_DENSITY_KG_M3 = 1000;
  const GRAVITY_MS2 = 9.81;
  const STANDARD_MOTOR_HP = [
    0.5, 0.75, 1, 1.5, 2, 3, 5, 7.5, 10, 15, 20, 25, 30, 40, 50, 60,
    75, 100, 125, 150, 200, 250, 300, 350, 400, 500,
  ];

  const FLUID_POWER_CONFIG = {
    air: {
      label: 'Air',
      flowUnits: ['CMH', 'CMM', 'CFM', 'm³/s'],
      headPressureLabel: 'Pressure',
      headPressureUnits: ['Pa', 'mmAq', 'kPa', 'inWG'],
      basePowerLabel: 'Air Power',
      engineeringNotes: [
        'Fan power formula',
        'Efficiency included',
        'Safety factor included',
        'Verify fan curve before final selection',
      ],
    },
    water: {
      label: 'Water',
      flowUnits: ['LPM', 'LPS', 'CMH', 'm³/hr', 'm³/s', 'GPM'],
      headPressureLabel: 'Head',
      headPressureUnits: ['m', 'ft', 'kPa', 'bar', 'psi'],
      basePowerLabel: 'Hydraulic Power',
      engineeringNotes: [
        'Hydraulic power formula',
        'Efficiency included',
        'Safety factor included',
        'Verify pump curve before final selection',
      ],
    },
  };

  function normalizeFluidType(fluidType) {
    const key = String(fluidType || '').toLowerCase();
    return FLUID_POWER_CONFIG[key] ? key : null;
  }

  function getFluidPowerModeConfig(fluidType) {
    const key = normalizeFluidType(fluidType) || 'air';
    const config = FLUID_POWER_CONFIG[key];
    return {
      ...config,
      flowUnits: [...config.flowUnits],
      headPressureUnits: [...config.headPressureUnits],
      engineeringNotes: [...config.engineeringNotes],
    };
  }

  function getRecommendedStandardMotor(recommendedHp) {
    if (!Number.isFinite(recommendedHp) || recommendedHp < 0) return null;
    const standardHp = STANDARD_MOTOR_HP.find((hp) => recommendedHp <= hp);
    if (!standardHp) return { hp: null, label: '>500 HP，需工程選型確認' };
    return { hp: standardHp, label: `${standardHp} HP` };
  }

  function isPositiveFinite(value) {
    return Number.isFinite(value) && value > 0;
  }

  function calculateFluidPower(input) {
    const fluidType = normalizeFluidType(input.fluidType);
    const flow = Number(input.flow);
    const headPressure = Number(input.headPressure);
    const efficiencyPercent = Number(input.efficiencyPercent);
    const safetyFactor = Number(input.safetyFactor);
    const errors = [];

    if (!fluidType) errors.push('Fluid Type 必須為 Air 或 Water');
    if (!isPositiveFinite(flow)) errors.push('Flow 必須 > 0');
    if (!isPositiveFinite(headPressure)) errors.push('Head / Pressure 必須 > 0');
    if (!isPositiveFinite(efficiencyPercent) || efficiencyPercent > 100) errors.push('Efficiency 必須 > 0 且 <= 100');
    if (!Number.isFinite(safetyFactor) || safetyFactor < 1) errors.push('Safety Factor 必須 >= 1');
    if (errors.length > 0) return { ok: false, errors };

    const config = FLUID_POWER_CONFIG[fluidType];
    const flowM3s = unitConversion.flowToM3s(flow, input.flowUnit);
    const efficiency = efficiencyPercent / 100;
    let headM = null;
    let pressurePa = null;
    let basePowerKw = null;

    if (!isPositiveFinite(flowM3s)) errors.push('Flow Unit 不支援或換算結果無效');

    if (fluidType === 'air') {
      pressurePa = unitConversion.pressureToPa(headPressure, input.headPressureUnit);
      if (!isPositiveFinite(pressurePa)) errors.push('Pressure Unit 不支援或換算結果無效');
      basePowerKw = flowM3s * pressurePa / 1000;
    } else {
      headM = unitConversion.headToMeters(headPressure, input.headPressureUnit);
      if (!isPositiveFinite(headM)) errors.push('Head Unit 不支援或換算結果無效');
      basePowerKw = WATER_DENSITY_KG_M3 * GRAVITY_MS2 * flowM3s * headM / 1000;
    }

    if (errors.length > 0) return { ok: false, errors };

    const motorInputPowerKw = basePowerKw / efficiency;
    const requiredHp = motorInputPowerKw * HP_PER_KW;
    const recommendedHp = requiredHp * safetyFactor;
    const values = [basePowerKw, motorInputPowerKw, requiredHp, recommendedHp];
    if (!values.every(isPositiveFinite)) return { ok: false, errors: ['計算結果無效，請確認輸入值'] };

    const standardMotor = getRecommendedStandardMotor(recommendedHp);
    return {
      ok: true,
      fluidType,
      flowM3s,
      pressurePa,
      headM,
      basePowerLabel: config.basePowerLabel,
      basePowerKw,
      motorInputPowerKw,
      requiredHp,
      recommendedHp,
      recommendedStandardMotorHp: standardMotor ? standardMotor.hp : null,
      recommendedStandardMotor: standardMotor ? standardMotor.label : '-',
      engineeringNotes: [...config.engineeringNotes],
    };
  }

  const api = {
    HP_PER_KW,
    STANDARD_MOTOR_HP,
    FLUID_POWER_CONFIG,
    getFluidPowerModeConfig,
    getRecommendedStandardMotor,
    calculateFluidPower,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (globalScope) globalScope.FluidPower = api;
})(typeof window !== 'undefined' ? window : globalThis);
