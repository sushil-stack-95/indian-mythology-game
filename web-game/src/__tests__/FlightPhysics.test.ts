import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { FlightPhysics } from '../engine/FlightPhysics';
import { getCharacter } from '../data/characters';

describe('FlightPhysics', () => {
  const tuning = getCharacter('jatayu_elder').tuning;

  it('maintains forward cruise motion without instant stall drop in level glide', () => {
    const physics = new FlightPhysics(tuning, new THREE.Vector3(0, 40, 0));
    for (let i = 0; i < 60; i++) {
      physics.step({ steerX: 0, steerY: 0, isDiving: false, flapTriggered: false }, 1 / 60);
    }
    expect(physics.state.forwardSpeed).toBeGreaterThan(tuning.vMin);
    expect(physics.state.position.z).toBeLessThan(-10);
    expect(physics.state.isStalling).toBe(false);
  });

  it('accelerates and builds solarCharge during Sun Dive', () => {
    const physics = new FlightPhysics(tuning, new THREE.Vector3(0, 80, 0));
    const initialSpeed = physics.state.forwardSpeed;
    for (let i = 0; i < 60; i++) {
      physics.step({ steerX: 0, steerY: -0.6, isDiving: true, flapTriggered: false }, 1 / 60);
    }
    expect(physics.state.forwardSpeed).toBeGreaterThan(initialSpeed + 4);
    expect(physics.state.solarCharge).toBeGreaterThan(0.5);
  });

  it('consumes flap charge on Flap trigger and recharges over flapRechargeSec', () => {
    const physics = new FlightPhysics(tuning, new THREE.Vector3(0, 40, 0));
    const startCharges = physics.state.flapCharges;
    physics.step({ steerX: 0, steerY: 0, isDiving: false, flapTriggered: true }, 1 / 60);
    expect(physics.state.flapCharges).toBe(startCharges - 1);
    expect(physics.state.flapAnimTimer).toBeGreaterThan(0);

    // Advance beyond recharge time
    const steps = Math.ceil((tuning.flapRechargeSec + 0.1) * 60);
    for (let i = 0; i < steps; i++) {
      physics.step({ steerX: 0, steerY: 0, isDiving: false, flapTriggered: false }, 1 / 60);
    }
    expect(physics.state.flapCharges).toBe(startCharges);
  });

  it('couples bank to yaw turn and auto-levels when steering is released', () => {
    const physics = new FlightPhysics(tuning, new THREE.Vector3(0, 40, 0));
    for (let i = 0; i < 30; i++) {
      physics.step({ steerX: 1, steerY: 0, isDiving: false, flapTriggered: false }, 1 / 60);
    }
    const bankedRoll = Math.abs(physics.state.rollDeg);
    expect(bankedRoll).toBeGreaterThan(20);
    expect(Math.abs(physics.state.yawDeg)).toBeGreaterThan(5);

    for (let i = 0; i < 90; i++) {
      physics.step({ steerX: 0, steerY: 0, isDiving: false, flapTriggered: false }, 1 / 60);
    }
    expect(Math.abs(physics.state.rollDeg)).toBeLessThan(2);
  });

  it('activates soft wind-wall pushback outside corridor bounds and cushions floor/ceiling', () => {
    const physics = new FlightPhysics(tuning, new THREE.Vector3(120, 2, 0));
    physics.step({ steerX: 0, steerY: 0, isDiving: false, flapTriggered: false }, 1 / 60, 95, 6, 180);
    expect(physics.state.inBoundaryWind).toBe(true);
    expect(physics.state.position.y).toBeGreaterThanOrEqual(6);
  });
});
