import {
  AdminRepository,
  RegistrationRepository,
  SettingsRepository,
  TeamRepository,
} from './interfaces';
import { MySQLAdminRepository } from './MySQLAdminRepository';
import { MySQLRegistrationRepository } from './MySQLRegistrationRepository';
import { MySQLSettingsRepository } from './MySQLSettingsRepository';
import { MySQLTeamRepository } from './MySQLTeamRepository';

const mysqlTeams = new MySQLTeamRepository();
const mysqlRegistrations = new MySQLRegistrationRepository();
const mysqlAdmins = new MySQLAdminRepository();
const mysqlSettings = new MySQLSettingsRepository();

export function getTeamRepository(): TeamRepository {
  return mysqlTeams;
}

export function getRegistrationRepository(): RegistrationRepository {
  return mysqlRegistrations;
}

export function getAdminRepository(): AdminRepository {
  return mysqlAdmins;
}

export function getSettingsRepository(): SettingsRepository {
  return mysqlSettings;
}
