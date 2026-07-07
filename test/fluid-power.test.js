const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { flowToM3s, pressureToPa, headToMeters } = require('../src/lib/engineering/unitConversion');
const { calculateFluidPower, getRecommendedStandardMotor } = require('../src/lib/engineering/fluidPower');

const appJs = fs.readFileSync('app.js', 'utf8');
const indexHtml = fs.readFileSync('index.html', 'utf8');

function approx(actual, expected, tolerance = 0.01) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} should be within ${tolerance} of ${expected}`);
}

test('fluid power unit conversions cover air pressure and water head units', () => {
  approx(flowToM3s(3600, 'CMH'), 1);
  approx(flowToM3s(60, 'CMM'), 1);
  approx(flowToM3s(1000, 'LPM'), 1 / 60);
  approx(pressureToPa(1, 'mmAq'), 9.80665);
  approx(pressureToPa(1, 'inWG'), 249.08891);
  approx(headToMeters(1, 'ft'), 0.3048);
  approx(headToMeters(1, 'bar'), 10.19368);
});

test('Air test case returns finite motor power and 5 HP standard motor', () => {
  const result = calculateFluidPower({
    fluidType: 'air',
    flow: 10000,
    flowUnit: 'CMH',
    headPressure: 1000,
    headPressureUnit: 'Pa',
    efficiencyPercent: 90,
    safetyFactor: 1.15,
  });

  assert.equal(result.ok, true);
  approx(result.basePowerKw, 2.7778);
  approx(result.motorInputPowerKw, 3.0864);
  approx(result.requiredHp, 4.139);
  approx(result.recommendedHp, 4.760);
  assert.equal(result.recommendedStandardMotorHp, 5);
  assert.equal(result.recommendedStandardMotor, '5 HP');
});

test('Water test case returns finite motor power and 10 HP standard motor', () => {
  const result = calculateFluidPower({
    fluidType: 'water',
    flow: 1000,
    flowUnit: 'LPM',
    headPressure: 30,
    headPressureUnit: 'm',
    efficiencyPercent: 90,
    safetyFactor: 1.15,
  });

  assert.equal(result.ok, true);
  approx(result.basePowerKw, 4.905);
  approx(result.motorInputPowerKw, 5.45);
  approx(result.requiredHp, 7.3086);
  approx(result.recommendedHp, 8.405);
  assert.equal(result.recommendedStandardMotorHp, 10);
  assert.equal(result.recommendedStandardMotor, '10 HP');
});

test('fluid power validation rejects invalid inputs and never returns NaN results', () => {
  const result = calculateFluidPower({
    fluidType: 'air',
    flow: 0,
    flowUnit: 'CMH',
    headPressure: -1,
    headPressureUnit: 'Pa',
    efficiencyPercent: 101,
    safetyFactor: 0.9,
  });

  assert.equal(result.ok, false);
  assert.ok(result.errors.includes('Flow 必須 > 0'));
  assert.ok(result.errors.includes('Head / Pressure 必須 > 0'));
  assert.ok(result.errors.includes('Efficiency 必須 > 0 且 <= 100'));
  assert.ok(result.errors.includes('Safety Factor 必須 >= 1'));
  assert.equal(getRecommendedStandardMotor(501).label, '>500 HP，需工程選型確認');
});

test('fluid power calculator is registered through existing home and tool registry', () => {
  assert.ok(indexHtml.includes('./src/lib/engineering/unitConversion.js'));
  assert.ok(indexHtml.includes('./src/lib/engineering/fluidPower.js'));
  assert.ok(appJs.includes("['fluidPower','B','風機 / 水泵馬力估算','依流量與揚程快速估算馬達容量']"));
  assert.ok(appJs.includes("fluidPower:{title:'風機 / 水泵馬力估算'"));
  assert.ok(appJs.includes('initFluidPowerTool'));
  assert.equal(appJs.includes('Q × ΔP / 1000'), false);
  assert.equal(appJs.includes('1000 × 9.81 × Q × H / 1000'), false);
});
