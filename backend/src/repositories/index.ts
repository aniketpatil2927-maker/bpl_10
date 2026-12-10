import { isDatabaseActive } from '../config/database';
import {
  AdminRepository,
  RegistrationRepository,
  SettingsRepository,
  TeamRepository,
} from './interfaces';
import { MockAdminRepository } from './MockAdminRepository';
import { MockRegistrationRepository } from './MockRegistrationRepository';
import { MockSettingsRepository } from './MockSettingsRepository';
import { MockTeamRepository } from './MockTeamRepository';
import { MySQLAdminRepository } from './MySQLAdminRepository';
import { MySQLRegistrationRepository } from './MySQLRegistrationRepository';
import { MySQLSettingsRepository } from './MySQLSettingsRepository';
import { MySQLTeamRepository } from './MySQLTeamRepository';

const mockTeams = new MockTeamRepository();
const mockRegistrations = new MockRegistrationRepository();
const mockAdmins = new MockAdminRepository();
const mockSettings = new MockSettingsRepository();

let mysqlTeams: MySQLTeamRepository | null = null;
let mysqlRegistrations: MySQLRegistrationRepository | null = null;
let mysqlAdmins: MySQLAdminRepository | null = null;
let mysqlSettings: MySQLSettingsRepository | null = null;

export function getTeamRepository(): TeamRepository {
  if (isDatabaseActive()) {
    mysqlTeams ??= new MySQLTeamRepository();
    return mysqlTeams;
  }
  return mockTeams;
}

export function getRegistrationRepository(): RegistrationRepository {
  if (isDatabaseActive()) {
    mysqlRegistrations ??= new MySQLRegistrationRepository();
    return mysqlRegistrations;
  }
  return mockRegistrations;
}

export function getAdminRepository(): AdminRepository {
  if (isDatabaseActive()) {
    mysqlAdmins ??= new MySQLAdminRepository();
    return mysqlAdmins;
  }
  return mockAdmins;
}

export function getSettingsRepository(): SettingsRepository {
  if (isDatabaseActive()) {
    mysqlSettings ??= new MySQLSettingsRepository();
    return mysqlSettings;
  }
  return mockSettings;
}
