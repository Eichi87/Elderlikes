// Öffentliche Schnittstelle der Engine.
export { ENGINE_VERSION, PACK_FORMAT, SAVE_FORMAT } from './version.js';
export { SYM, ALL_SYMBOLS, satisfies, minimalSubset, countValue, matchesSym, diceConds, costConds } from './dice.js';
export {
  createGame,
  apply,
  canApply,
  RuleError,
  indexPack,
  tasksOf,
  openTasks,
  remainingTasks,
  activePlayer,
  playerById,
  findSlot,
  trophyTotal,
  isDieAvailable,
  activeRules,
  pendingChoice,
  autoDiscard,
  monsterOptions,
  fameRanking,
  DEFAULT_OPTIONS,
  MEAN_KEY_FAME,
  ITEM_DECKS,
  SHOP_PRICES,
  HEAL_FULL_ONE,
  HEAL_FULL_BOTH,
  BOARD_SIZE,
  CLOCK_STEPS,
  MAX_PLAYERS,
} from './game.js';
export { chooseAction } from './ai.js';
