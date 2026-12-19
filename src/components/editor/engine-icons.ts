import MariaDB from '../../assets/icons/databases/mariadb.svg';
import MongoDB from '../../assets/icons/databases/mongodb.svg';
import MySQL from '../../assets/icons/databases/mysql.svg';
import PostgreSQL from '../../assets/icons/databases/postgresql.svg';
import SQLite from '../../assets/icons/databases/sqlite.svg';
import type { EngineIcon } from '../../lib/home/engines';

// One icon per engine key (spec 0003, AC-24; spec 0008, Value sourcing; spec 0012,
// AC-2), shared by Home's engines diagram and the features page. Simple Icons (CC0),
// monochrome in the current text color, for SQLite, PostgreSQL, MySQL, MariaDB and
// MongoDB. Amazon DocumentDB reads under MongoDB (spec 0013), so it has no icon.
export const engineIcons = {
  sqlite: SQLite,
  postgresql: PostgreSQL,
  mysql: MySQL,
  mariadb: MariaDB,
  mongodb: MongoDB,
} as const satisfies Record<EngineIcon, unknown>;

const isEngineIcon = (key: string): key is EngineIcon => Object.hasOwn(engineIcons, key);

/**
 * The SVG for an icon key from src/content/engines/engines.yaml. The schema only
 * accepts keys listed in `ENGINE_ICONS`, so an unknown key means the two drifted.
 */
export const engineIcon = (key: string): (typeof engineIcons)[EngineIcon] => {
  if (!isEngineIcon(key)) throw new Error(`[engines] No icon for "${key}" in src/components/editor/engine-icons.ts.`);
  return engineIcons[key];
};
