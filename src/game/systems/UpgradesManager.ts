import { SaveManager } from './SaveManager';

export interface Upgrades {
  projectileSpeed: number; // Level 0-5
  laserSight: number;      // Level 0-3
}

export class UpgradesManager {
  static getUpgrades(): Upgrades {
    return SaveManager.load().upgrades;
  }

  static saveUpgrades(upgrades: Upgrades) {
    SaveManager.update({ upgrades });
  }

  static upgradeProjectileSpeed(): boolean {
    const upgrades = this.getUpgrades();
    if (upgrades.projectileSpeed < 5) {
      upgrades.projectileSpeed++;
      this.saveUpgrades(upgrades);
      return true;
    }
    return false;
  }

  static upgradeLaserSight(): boolean {
    const upgrades = this.getUpgrades();
    if (upgrades.laserSight < 3) {
      upgrades.laserSight++;
      this.saveUpgrades(upgrades);
      return true;
    }
    return false;
  }

  static getProjectileSpeedValue(): number {
    const level = this.getUpgrades().projectileSpeed;
    return 15 + level * 2; // Base 15, Max 25
  }

  static getLaserSightValue(): number {
    const level = this.getUpgrades().laserSight;
    return 5 + level * 3; // Base 5 points, Max 14 points in trajectory
  }
}
