// Local storage persistence module
// Simple key-value store in localStorage for teams, battles, and box data

const STORAGE_KEYS = {
  TEAMS: 'go-tracker:teams',
  BATTLES: 'go-tracker:battles',
  BOX: 'go-tracker:box',
  USER_ID: 'go-tracker:userId',
};

// Generate or retrieve a local user ID
export const getLocalUserId = () => {
  let userId = localStorage.getItem(STORAGE_KEYS.USER_ID);
  if (!userId) {
    userId = `user-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    localStorage.setItem(STORAGE_KEYS.USER_ID, userId);
  }
  return userId;
};

// Helper to get all data for a given user
const getStorageData = (key) => {
  try {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    console.error(`Error reading from localStorage (${key}):`, e);
    return [];
  }
};

// Helper to save data to localStorage
const saveStorageData = (key, data) => {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    console.error(`Error writing to localStorage (${key}):`, e);
  }
};

// TEAMS
export const getTeams = () => getStorageData(STORAGE_KEYS.TEAMS);

export const addTeam = (team) => {
  const teams = getTeams();
  const newTeam = {
    id: `team-${Date.now()}`,
    ...team,
    createdAt: new Date().toISOString(),
  };
  teams.push(newTeam);
  saveStorageData(STORAGE_KEYS.TEAMS, teams);
  return newTeam;
};

export const deleteTeam = (teamId) => {
  const teams = getTeams();
  const filtered = teams.filter(t => t.id !== teamId);
  saveStorageData(STORAGE_KEYS.TEAMS, filtered);
};

// BATTLES
export const getBattles = () => {
  const battles = getStorageData(STORAGE_KEYS.BATTLES);
  // Sort by createdAt descending
  return battles.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
};

export const addBattle = (battle) => {
  const battles = getBattles();
  const newBattle = {
    id: `battle-${Date.now()}`,
    ...battle,
    createdAt: new Date().toISOString(),
  };
  battles.push(newBattle);
  saveStorageData(STORAGE_KEYS.BATTLES, battles);
  return newBattle;
};

export const deleteBattle = (battleId) => {
  const battles = getBattles();
  const filtered = battles.filter(b => b.id !== battleId);
  saveStorageData(STORAGE_KEYS.BATTLES, filtered);
};

// BOX
export const getBox = () => getStorageData(STORAGE_KEYS.BOX);

export const addToBox = (pokemon) => {
  const box = getBox();
  const newEntry = {
    id: `box-${Date.now()}`,
    ...pokemon,
    createdAt: new Date().toISOString(),
  };
  box.push(newEntry);
  saveStorageData(STORAGE_KEYS.BOX, box);
  return newEntry;
};

export const deleteFromBox = (boxId) => {
  const box = getBox();
  const filtered = box.filter(b => b.id !== boxId);
  saveStorageData(STORAGE_KEYS.BOX, filtered);
};

// Clear all data (useful for debugging)
export const clearAllData = () => {
  localStorage.removeItem(STORAGE_KEYS.TEAMS);
  localStorage.removeItem(STORAGE_KEYS.BATTLES);
  localStorage.removeItem(STORAGE_KEYS.BOX);
};
