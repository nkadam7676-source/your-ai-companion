export class FullBodyAnimationController {
  constructor(vrm) {
    this.vrm = vrm;
    this.humanoid = vrm?.humanoid;
    this.mood = 'neutral';
    this.animation = 'idle';
    this.time = 0;
    this.speed = 1;
    this.baseRotations = new Map();

    this.bones = [
      'neck', 'chest', 'upperChest',
      'leftShoulder', 'rightShoulder',
      'hips',
      'leftUpperLeg', 'rightUpperLeg',
      'leftLowerLeg', 'rightLowerLeg',
      'leftFoot', 'rightFoot',
      'leftToes', 'rightToes'
    ];

    const fingers = [
      'ThumbMetacarpal', 'ThumbProximal', 'ThumbDistal',
      'IndexProximal', 'IndexIntermediate', 'IndexDistal',
      'MiddleProximal', 'MiddleIntermediate', 'MiddleDistal',
      'RingProximal', 'RingIntermediate', 'RingDistal',
      'LittleProximal', 'LittleIntermediate', 'LittleDistal'
    ];

    ['left', 'right'].forEach(side => {
      fingers.forEach(finger => this.bones.push(side + finger));
    });

    this.captureBasePose();
  }

  getBone(name) {
    return this.humanoid?.getNormalizedBoneNode(name) || null;
  }

  captureBasePose() {
    this.bones.forEach(name => {
      const bone = this.getBone(name);
      if (bone) {
        this.baseRotations.set(name, {
          x: bone.rotation.x,
          y: bone.rotation.y,
          z: bone.rotation.z
        });
      }
    });
  }

  setMood(mood) {
    this.mood = String(mood || 'neutral').toLowerCase();
  }

  play(name) {
    this.animation = String(name || 'idle').toLowerCase();
  }

  stop() {
    this.animation = 'idle';
  }

  update(delta) {
    if (!this.humanoid) return;

    this.time += Math.min(delta, 0.05) * this.speed;

    const t = this.time;
    const wave = Math.sin(t * 2);
    const breath = Math.sin(t * 1.5);
    const offsets = new Map();

    const add = (name, x = 0, y = 0, z = 0) => {
      const old = offsets.get(name) || { x: 0, y: 0, z: 0 };
      offsets.set(name, {
        x: old.x + x,
        y: old.y + y,
        z: old.z + z
      });
    };

    // Natural breathing and gentle posture
    add('chest', breath * 0.012, 0, 0);
    add('upperChest', breath * 0.008, 0, 0);
    add('neck', Math.sin(t * 1.2) * 0.01, 0, 0);
    add('hips', 0, 0, wave * 0.004);

    add('leftShoulder', 0, 0, wave * 0.01);
    add('rightShoulder', 0, 0, -wave * 0.01);

    // Mood-based body language
    if (this.mood === 'happy') {
      add('chest', -0.025, 0, 0);
      add('leftShoulder', 0, 0, -0.02);
      add('rightShoulder', 0, 0, 0.02);
    } else if (this.mood === 'sad') {
      add('chest', 0.045, 0, 0);
      add('neck', 0.025, 0, 0);
      add('leftShoulder', 0, 0, 0.025);
      add('rightShoulder', 0, 0, -0.025);
    } else if (this.mood === 'angry') {
      add('chest', -0.015, 0, 0);
      add('leftShoulder', 0, 0, -0.03);
      add('rightShoulder', 0, 0, 0.03);
    } else if (this.mood === 'surprised') {
      add('chest', -0.02, 0, 0);
      add('upperChest', -0.015, 0, 0);
    }

    // Walking animation
    if (this.animation === 'walk' || this.animation === 'walking') {
      const stride = Math.sin(t * 5) * 0.28;

      add('leftUpperLeg', stride, 0, 0);
      add('rightUpperLeg', -stride, 0, 0);

      add('leftLowerLeg', Math.max(0, -stride) * 0.65, 0, 0);
      add('rightLowerLeg', Math.max(0, stride) * 0.65, 0, 0);

      add('leftFoot', Math.max(0, stride) * 0.12, 0, 0);
      add('rightFoot', Math.max(0, -stride) * 0.12, 0, 0);
    }

    // Apply only bones owned by this controller
    this.baseRotations.forEach((base, name) => {
      const bone = this.getBone(name);
      if (!bone) return;

      const offset = offsets.get(name) || { x: 0, y: 0, z: 0 };
      bone.rotation.set(
        base.x + offset.x,
        base.y + offset.y,
        base.z + offset.z
      );
    });
  }

  dispose() {
    this.baseRotations.clear();
    this.humanoid = null;
    this.vrm = null;
  }
}
