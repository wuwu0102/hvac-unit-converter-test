(function (globalScope) {
  const PRESSURE_TO_PA = {
    Pa: 1,
    mmAq: 9.80665,
    kPa: 1000,
    inWG: 249.08891,
    mH2O: 9806.65,
    bar: 100000,
    psi: 6894.757293168,
  };

  const FLOW_TO_M3S = {
    LPM: 1 / 60000,
    LPS: 1 / 1000,
    CMH: 1 / 3600,
    CMM: 1 / 60,
    CFM: 0.00047194745,
    'm³/hr': 1 / 3600,
    'm³/s': 1,
    GPM: 0.003785411784 / 60,
  };

  const HEAD_TO_M = {
    m: 1,
    ft: 0.3048,
    kPa: 1000 / (1000 * 9.81),
    bar: 100000 / (1000 * 9.81),
    psi: 6894.757293168 / (1000 * 9.81),
  };

  function convertByFactor(value, unit, factors) {
    const factor = factors[unit];
    if (!Number.isFinite(value) || !factor) return NaN;
    return value * factor;
  }

  function pressureToPa(value, unit) {
    return convertByFactor(value, unit, PRESSURE_TO_PA);
  }

  function paToPressure(value, unit) {
    const factor = PRESSURE_TO_PA[unit];
    if (!Number.isFinite(value) || !factor) return NaN;
    return value / factor;
  }

  function flowToM3s(value, unit) {
    return convertByFactor(value, unit, FLOW_TO_M3S);
  }

  function headToMeters(value, unit) {
    return convertByFactor(value, unit, HEAD_TO_M);
  }

  const api = { PRESSURE_TO_PA, FLOW_TO_M3S, HEAD_TO_M, pressureToPa, paToPressure, flowToM3s, headToMeters };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (globalScope) globalScope.EngineeringUnitConversion = api;
})(typeof window !== 'undefined' ? window : globalThis);
