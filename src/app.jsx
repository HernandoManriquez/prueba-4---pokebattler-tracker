import React, { useState, useEffect, useMemo, useRef } from 'react';
import * as storage from './storage';
import { 
  Swords, 
  Trophy, 
  Users, 
  Plus, 
  Trash2, 
  Activity, 
  History,
  Skull,
  X,
  User,
  LogOut,
  BarChart3,
  Medal,
  Package, 
  Star,
  LayoutDashboard,
  TrendingUp,
  TrendingDown,
  Crosshair,
  Calendar,
  Filter
} from 'lucide-react';

/* ===========================================================================
   LAYER 1: CONFIGURACIÓN Y CONSTANTES
   =========================================================================== */

const CONSTANTS = {
  LEAGUES: [
    { label: 'Great League (1500)', value: 'Great League', short: 'GL' },
    { label: 'Ultra League (2500)', value: 'Ultra League', short: 'UL' },
    { label: 'Master League (∞)', value: 'Master League', short: 'ML' },
    { label: 'Little Cup (500)', value: 'Little Cup', short: 'LC' }
  ]
};

/* ===========================================================================
   LAYER 2: UTILS & API SERVICES
   =========================================================================== */

const getPokemonSpriteUrl = (name) => {
  if (!name) return null;
  let normalized = name.trim().toLowerCase();
  
  // 1. Limpieza básica
  normalized = normalized.normalize("NFD").replace(/[\u0300-\u036f]/g, ""); // Quitar acentos

  // 2. Normalización de Variantes Regionales para PokemonDB (Requieren sufijo adjetivo: -alolan, -galarian)
  // Reemplazamos tanto si viene con espacio ("sandshrew alola") como si viene de la API ("sandshrew-alola")
  if (normalized.includes('alola')) normalized = normalized.replace(/[-\s]alola/, '-alolan');
  if (normalized.includes('galar')) normalized = normalized.replace(/[-\s]galar/, '-galarian');
  if (normalized.includes('hisui')) normalized = normalized.replace(/[-\s]hisui/, '-hisuian');
  if (normalized.includes('paldea')) normalized = normalized.replace(/[-\s]paldea/, '-paldean');

  // 3. Limpieza final de caracteres
  normalized = normalized
    .replace(/\./g, '')       // Mr. Mime -> mr mime
    .replace(/\s+/g, '-')     // mr mime -> mr-mime
    .replace(/['’]/g, '')     // Farfetch'd -> farfetchd
    .replace(/♀/g, '-f')      // Nidoran♀ -> nidoran-f
    .replace(/♂/g, '-m');     // Nidoran♂ -> nidoran-m

  return `https://img.pokemondb.net/sprites/home/normal/${normalized}.png`;
};

const formatDate = (timestamp) => {
  if (!timestamp) return '';
  const date = timestamp instanceof Date ? timestamp : timestamp.toDate();
  return new Intl.DateTimeFormat('es-ES', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(date);
};

/* ===========================================================================
   LAYER 3: CUSTOM HOOKS
   =========================================================================== */

const useAuth = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Mock user: generar un usuario local anónimo
    const userId = storage.getLocalUserId();
    setUser({
      uid: userId,
      isAnonymous: true,
    });
    setLoading(false);
  }, []);

  const logout = () => {
    localStorage.clear();
    storage.getLocalUserId(); // Regenera nuevo userId
    setUser(null);
  };

  return { user, loading, logout };
};

const useBattleData = (userId) => {
  const [teams, setTeams] = useState([]);
  const [battles, setBattles] = useState([]);
  const [box, setBox] = useState([]);

  // Cargar datos iniciales desde localStorage
  useEffect(() => {
    if (!userId) return;
    setTeams(storage.getTeams());
    setBattles(storage.getBattles());
    setBox(storage.getBox());
  }, [userId]);

  const addTeam = async (data) => {
    const newTeam = storage.addTeam(data);
    setTeams(storage.getTeams());
    return newTeam;
  };

  const deleteTeam = async (id) => {
    storage.deleteTeam(id);
    setTeams(storage.getTeams());
  };

  const addBattle = async (data) => {
    const newBattle = storage.addBattle(data);
    setBattles(storage.getBattles());
    return newBattle;
  };

  const deleteBattle = async (id) => {
    storage.deleteBattle(id);
    setBattles(storage.getBattles());
  };

  const addToBox = async (data) => {
    const newBoxEntry = storage.addToBox(data);
    setBox(storage.getBox());
    return newBoxEntry;
  };

  const deleteFromBox = async (id) => {
    storage.deleteFromBox(id);
    setBox(storage.getBox());
  };

  return { teams, battles, box, addTeam, deleteTeam, addBattle, deleteBattle, addToBox, deleteFromBox };
};

const usePokemonList = () => {
  const [list, setList] = useState([]);
  
  useEffect(() => {
    const fetchList = async () => {
      try {
        // Aumentamos el límite para incluir formas (IDs > 10000)
        const res = await fetch('https://pokeapi.co/api/v2/pokemon?limit=5000');
        const data = await res.json();
        
        // Filtramos para mantener el autocompletado limpio
        const cleanList = data.results
          .map(p => p.name)
          .filter(name => {
             // 1. Incluir variantes regionales explicitas
             const isRegional = name.includes('-alola') || name.includes('-galar') || name.includes('-hisui') || name.includes('-paldea');
             const isMega = name.includes('-mega');
             const isNoise = name.includes('-totem') || name.includes('-gmax') || name.includes('-starter') || name.includes('-cap');
             
             // Mantenemos si es base O si es regional/mega válido
             return (!isNoise);
          });
          
        setList(cleanList);
      } catch (e) {
        console.error("Error fetching pokemon list", e);
      }
    };
    fetchList();
  }, []);
  
  return list;
};

/* ===========================================================================
   LAYER 4: UI ATOMS
   =========================================================================== */

const PokemonAvatar = ({ name, size = "md", className = "" }) => {
  const [error, setError] = useState(false);
  const src = getPokemonSpriteUrl(name);
  useEffect(() => { setError(false); }, [name]);

  const sizes = { sm: "w-8 h-8", md: "w-12 h-12", lg: "w-16 h-16", xl: "w-20 h-20" };

  return (
    <div className={`relative shrink-0 flex items-center justify-center rounded-full overflow-hidden transition-all ${sizes[size]} ${className}`} title={name}>
      {!error && name && src ? (
        <img 
          src={src} 
          alt={name} 
          onError={(e) => { setError(true); }}
          className="w-full h-full object-contain drop-shadow-md hover:scale-110 transition-transform"
          loading="lazy"
        />
      ) : (
        <div className="w-full h-full bg-slate-800 flex items-center justify-center border border-slate-700 rounded-full">
          <span className="text-[10px] font-bold text-slate-500 uppercase">{name?.[0] || '?'}</span>
        </div>
      )}
    </div>
  );
};

const PokemonInput = ({ value, onChange, placeholder, list, priorityList = [] }) => {
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  
  const handleChange = (e) => {
    const val = e.target.value;
    onChange(val);
    if (val.length > 1) {
      const normalizedVal = val.toLowerCase();
      
      const priorityMatches = priorityList
        .filter(p => p.toLowerCase().includes(normalizedVal))
        .map(p => ({ name: p, isPriority: true }));

      const globalMatches = list
        .filter(p => p.includes(normalizedVal) && !priorityMatches.some(pm => pm.name === p))
        .slice(0, 5)
        .map(p => ({ name: p, isPriority: false }));

      setSuggestions([...priorityMatches, ...globalMatches]);
      setShowSuggestions(true);
    } else {
      setShowSuggestions(false);
    }
  };

  const selectSuggestion = (name) => {
    onChange(name);
    setShowSuggestions(false);
  };

  return (
    <div className="relative w-full">
      <input 
        type="text"
        value={value}
        onChange={handleChange}
        onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
        placeholder={placeholder}
        className="w-full bg-slate-900/50 border border-slate-700 rounded px-3 py-2 text-sm text-white focus:border-indigo-500 outline-none transition-colors capitalize"
      />
      {showSuggestions && suggestions.length > 0 && (
        <div className="absolute z-50 w-full bg-slate-800 border border-slate-700 rounded-lg mt-1 shadow-xl max-h-56 overflow-y-auto custom-scrollbar">
          {suggestions.map((s, idx) => (
            <div 
              key={`${s.name}-${idx}`} 
              onClick={() => selectSuggestion(s.name)}
              className={`px-3 py-2 text-sm cursor-pointer capitalize flex items-center justify-between group transition-colors ${s.isPriority ? 'bg-indigo-900/20 hover:bg-indigo-600 text-indigo-200 hover:text-white' : 'text-slate-300 hover:bg-slate-700 hover:text-white'}`}
            >
              <div className="flex items-center gap-2">
                {s.isPriority && <Star size={12} className="text-amber-400 fill-amber-400" />}
                <span>{s.name}</span>
              </div>
              <img src={getPokemonSpriteUrl(s.name)} className="w-8 h-8 opacity-80 group-hover:opacity-100" alt="" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const StatBar = ({ label, value, total, color = "indigo" }) => {
  const percent = total > 0 ? Math.round((value / total) * 100) : 0;
  const colors = {
    indigo: "bg-indigo-500",
    emerald: "bg-emerald-500",
    amber: "bg-amber-500",
    red: "bg-red-500"
  };

  return (
    <div className="w-full">
      <div className="flex justify-between text-xs mb-1">
        <span className="text-slate-400 font-medium capitalize truncate max-w-[120px]">{label}</span>
        <span className="text-white font-mono">{percent}% <span className="text-slate-600">({value}/{total})</span></span>
      </div>
      <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
        <div 
          className={`h-full rounded-full transition-all duration-500 ${colors[color]}`} 
          style={{ width: `${percent}%` }}
        ></div>
      </div>
    </div>
  );
};

/* ===========================================================================
   LAYER 5: FEATURES & VISTAS
   =========================================================================== */

const TabButton = ({ active, onClick, icon: Icon, label }) => (
  <button 
    onClick={onClick}
    className={`flex-1 flex flex-col items-center justify-center p-3 border-b-2 transition-all ${active ? 'border-indigo-500 text-indigo-400 bg-indigo-500/5' : 'border-transparent text-slate-500 hover:text-slate-300'}`}
  >
    <Icon size={18} className="mb-1" />
    <span className="text-[10px] font-bold uppercase tracking-wide">{label}</span>
  </button>
);

const Dashboard = ({ stats, battles, onDeleteBattle, setView, authReady }) => {
  const [activeTab, setActiveTab] = useState('overview'); 
  const [filterDate, setFilterDate] = useState('');
  const [filterRange, setFilterRange] = useState('all'); // all, week, season

  // Lógica de Filtrado para el Historial
  const filteredBattles = useMemo(() => {
    if (activeTab !== 'history') return battles;
    
    let filtered = [...battles];
    const now = new Date();

    if (filterDate) {
      // Filtrar por día específico
      const target = new Date(filterDate).toDateString();
      filtered = filtered.filter(b => {
         const d = b.createdAt instanceof Date ? b.createdAt : b.createdAt.toDate();
         return d.toDateString() === target;
      });
    } else if (filterRange === 'week') {
      const weekAgo = new Date(now.setDate(now.getDate() - 7));
      filtered = filtered.filter(b => (b.createdAt instanceof Date ? b.createdAt : b.createdAt.toDate()) >= weekAgo);
    } else if (filterRange === 'season') {
      const seasonAgo = new Date(now.setMonth(now.getMonth() - 3));
      filtered = filtered.filter(b => (b.createdAt instanceof Date ? b.createdAt : b.createdAt.toDate()) >= seasonAgo);
    }

    return filtered;
  }, [battles, activeTab, filterDate, filterRange]);


  const AnalysisCard = ({ title, icon: Icon, items, color }) => (
    <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
      <h3 className={`text-xs font-bold uppercase tracking-wider mb-3 flex items-center gap-2 ${color}`}>
         <Icon size={14} /> {title}
      </h3>
      <div className="space-y-3">
        {items.length === 0 && <p className="text-xs text-slate-600 italic">Datos insuficientes.</p>}
        {items.map((item, i) => (
          <div key={i} className="flex items-center justify-between">
             <div className="flex items-center gap-2">
               <PokemonAvatar name={item.name} size="sm" className="bg-slate-900" />
               <span className="text-sm text-slate-300 font-medium capitalize">{item.name}</span>
             </div>
             <div className="text-right">
               <div className={`text-xs font-bold ${color}`}>
                 {item.percent}%
               </div>
               <div className="text-[10px] text-slate-500">
                 {item.relevantVal}/{item.total}
               </div>
             </div>
          </div>
        ))}
      </div>
    </div>
  );
  
  return (
    <div className="space-y-4 animate-fade-in h-full flex flex-col">
      {/* Selector de Pestañas */}
      <div className="flex bg-slate-900 border-b border-slate-800 sticky top-0 z-10 -mx-4 px-4 overflow-x-auto no-scrollbar">
        <TabButton active={activeTab === 'overview'} onClick={() => setActiveTab('overview')} icon={LayoutDashboard} label="Resumen" />
        <TabButton active={activeTab === 'analysis'} onClick={() => setActiveTab('analysis')} icon={Crosshair} label="Análisis" />
        <TabButton active={activeTab === 'leagues'} onClick={() => setActiveTab('leagues')} icon={BarChart3} label="Ligas" />
        <TabButton active={activeTab === 'history'} onClick={() => setActiveTab('history')} icon={History} label="Historial" />
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar py-2">
        
        {/* 1. VIEW: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-6 animate-slide-up">
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-slate-800 p-4 rounded-xl border border-slate-700 relative overflow-hidden">
                <div className="absolute top-0 right-0 p-3 opacity-10"><Swords size={48}/></div>
                <span className="text-slate-400 text-xs font-bold uppercase mb-1 block">Batallas</span>
                <span className="text-3xl font-white font-mono tracking-tighter">{stats.total}</span>
              </div>
              <div className="bg-gradient-to-br from-indigo-600 to-violet-700 p-4 rounded-xl border border-indigo-400/50 text-white relative overflow-hidden shadow-lg shadow-indigo-900/40">
                <div className="absolute top-0 right-0 p-3 opacity-20"><Trophy size={48}/></div>
                <span className="text-indigo-100 text-xs font-bold uppercase mb-1 block">Win Rate</span>
                <span className="text-3xl font-bold tracking-tighter">{stats.rate}<span className="text-sm align-top opacity-70">%</span></span>
              </div>
            </div>

            <div className="space-y-3 animate-slide-up pt-2">
               <div className="flex justify-between items-end mb-2">
                 <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Últimas 5 Batallas</h3>
                 <button onClick={() => setActiveTab('history')} className="text-[10px] text-indigo-400 hover:text-indigo-300">Ver todas</button>
               </div>
               {battles.slice(0, 5).map(battle => (
                  <BattleHistoryCard key={battle.id} battle={battle} onDelete={onDeleteBattle} compact />
               ))}
               {battles.length === 0 && <p className="text-center text-slate-600 italic text-sm py-4">Sin actividad reciente.</p>}
            </div>
          </div>
        )}

        {/* 2. VIEW: ANALYSIS */}
        {activeTab === 'analysis' && (
          <div className="space-y-4 animate-slide-up">
             <div className="bg-slate-800/50 p-3 rounded-lg text-xs text-slate-400 text-center mb-2">
               Analizando {stats.total} batallas. (Datos de muestra &gt; 2).
             </div>
             <AnalysisCard title="Tus Amenazas (Counters)" icon={AlertTriangle} items={stats.analysis.worstMatchups} color="text-red-400" />
             <AnalysisCard title="Tus Presas (Wins)" icon={Crosshair} items={stats.analysis.bestMatchups} color="text-emerald-400" />
             <AnalysisCard title="Tu MVP" icon={Medal} items={stats.analysis.myMVP} color="text-indigo-400" />
             <AnalysisCard title="Eslabón Débil" icon={TrendingDown} items={stats.analysis.myWeakLink} color="text-amber-400" />
          </div>
        )}

        {/* 3. VIEW: LEAGUES */}
        {activeTab === 'leagues' && (
          <div className="animate-slide-up bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-4">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Rendimiento por Liga</h3>
            {Object.keys(stats.byLeague).length === 0 && <p className="text-xs text-slate-600 italic">No hay datos suficientes.</p>}
            {Object.entries(stats.byLeague).map(([league, data]) => (
              <StatBar key={league} label={league} value={data.wins} total={data.total} color={data.wins/data.total > 0.5 ? 'emerald' : 'amber'} />
            ))}
          </div>
        )}

        {/* 4. VIEW: HISTORY (Con Filtros de Fecha) */}
        {activeTab === 'history' && (
          <div className="space-y-3 animate-slide-up">
            
            {/* Filtros */}
            <div className="bg-slate-800 p-3 rounded-xl border border-slate-700 flex flex-col gap-3">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-slate-400 uppercase flex items-center gap-2">
                  <Filter size={14}/> Filtrar
                </span>
                { (filterDate || filterRange !== 'all') && 
                  <button 
                    onClick={() => {setFilterDate(''); setFilterRange('all')}} 
                    className="text-[10px] text-red-400 hover:text-red-300"
                  >
                    Limpiar
                  </button>
                }
              </div>
              
              <div className="flex gap-2">
                <input 
                  type="date" 
                  value={filterDate}
                  onChange={(e) => { setFilterDate(e.target.value); setFilterRange('custom'); }}
                  className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-white outline-none focus:border-indigo-500 flex-1"
                />
              </div>

              <div className="flex gap-2">
                 <button 
                   onClick={() => {setFilterRange('week'); setFilterDate('');}}
                   className={`flex-1 text-[10px] py-1 rounded border transition-colors ${filterRange === 'week' ? 'bg-indigo-600 border-indigo-500 text-white' : 'bg-slate-900 border-slate-700 text-slate-400'}`}
                 >
                   7 días
                 </button>
                 <button 
                   onClick={() => {setFilterRange('season'); setFilterDate('');}}
                   className={`flex-1 text-[10px] py-1 rounded border transition-colors ${filterRange === 'season' ? 'bg-indigo-600 border-indigo-500 text-white' : 'bg-slate-900 border-slate-700 text-slate-400'}`}
                 >
                   3 Meses
                 </button>
                 <button 
                   onClick={() => {setFilterRange('all'); setFilterDate('');}}
                   className={`flex-1 text-[10px] py-1 rounded border transition-colors ${filterRange === 'all' ? 'bg-indigo-600 border-indigo-500 text-white' : 'bg-slate-900 border-slate-700 text-slate-400'}`}
                 >
                   Todo
                 </button>
              </div>
            </div>

            {/* Lista Filtrada */}
            <div className="space-y-3">
              {filteredBattles.map(battle => (
                <BattleHistoryCard key={battle.id} battle={battle} onDelete={onDeleteBattle} />
              ))}
              {filteredBattles.length === 0 && (
                <div className="text-center text-slate-500 text-sm py-8 border-2 border-dashed border-slate-800 rounded-xl">
                  No se encontraron batallas en este rango.
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const BattleHistoryCard = ({ battle, onDelete, compact = false }) => {
  const isWin = battle.result === 'win';
  const isLoss = battle.result === 'loss';
  
  const style = {
    container: isWin 
      ? 'bg-gradient-to-b from-emerald-900/20 to-slate-900 border-emerald-500/30' 
      : isLoss 
        ? 'bg-gradient-to-b from-red-900/20 to-slate-900 border-red-500/30' 
        : 'bg-gradient-to-b from-amber-900/20 to-slate-900 border-amber-500/30',
    label: isWin ? 'text-emerald-400' : isLoss ? 'text-red-400' : 'text-amber-400',
    labelText: isWin ? 'WIN' : isLoss ? 'LOSS' : 'TIE',
  };

  const leagueLabel = CONSTANTS.LEAGUES.find(l => l.value === battle.league)?.short || "UNK";

  // Diseño Compacto para el Dashboard
  if (compact) {
    return (
      <div className={`relative rounded-lg border p-2 flex items-center justify-between ${style.container}`}>
         <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded flex items-center justify-center font-black text-xs ${isWin ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}>
              {style.labelText[0]}
            </div>
            <div>
               <div className="flex items-center gap-2">
                 <span className="text-[10px] bg-slate-800 px-1.5 py-0.5 rounded text-slate-400 border border-slate-700">{leagueLabel}</span>
                 <span className="text-[10px] text-slate-500">{formatDate(battle.createdAt).split(',')[0]}</span>
               </div>
               <div className="flex -space-x-1 mt-1">
                  {battle.opponentTeam?.slice(0,3).map((name, i) => (
                    <PokemonAvatar key={i} name={name} size="sm" className="w-5 h-5 bg-slate-800 border border-slate-700" />
                  ))}
               </div>
            </div>
         </div>
      </div>
    );
  }

  // Diseño Completo
  return (
    <div className={`relative rounded-xl border shadow-lg p-4 animate-fade-in ${style.container}`}>
      <div className="absolute top-0 right-0 bg-slate-900/80 backdrop-blur px-3 py-1 rounded-bl-xl border-b border-l border-slate-800">
        <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{leagueLabel}</span>
      </div>
      <div className="flex justify-between items-start mb-4 mt-1">
        <div className="flex flex-col">
          <span className={`text-sm font-black tracking-widest ${style.label}`}>{isWin ? 'VICTORIA' : isLoss ? 'DERROTA' : 'EMPATE'}</span>
          <span className="text-[10px] text-slate-500 font-mono uppercase">{formatDate(battle.createdAt)}</span>
        </div>
      </div>
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider w-16">Yo</div>
          <div className="flex items-center gap-2 flex-1 justify-end">
            {battle.myTeamSnapshot?.pokemon?.map((p, i) => (
              <div key={i} className="flex flex-col items-center">
                <PokemonAvatar name={p.species} size="lg" className="bg-slate-800/50 border border-slate-700/50 shadow-lg" />
              </div>
            ))}
          </div>
        </div>
        <div className="w-full h-px bg-slate-800 relative flex items-center justify-center border-t border-slate-800/50">
           <div className="bg-slate-900 px-2 text-[10px] font-black text-slate-600">VS</div>
        </div>
        <div className="flex items-center justify-between">
          <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider w-16">Rival</div>
          <div className="flex items-center gap-2 flex-1 justify-end">
            {battle.opponentTeam?.map((name, i) => (
              <div key={i} className="flex flex-col items-center">
                 <PokemonAvatar name={name} size="lg" className="bg-slate-800/50 border border-slate-700/50 shadow-lg" />
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-3 pt-3 border-t border-slate-800/50 flex justify-end">
         <button onClick={() => onDelete(battle.id)} className="text-xs text-slate-600 hover:text-red-400 flex items-center gap-1 transition-colors">
            <Trash2 size={12} /> Eliminar
         </button>
      </div>
    </div>
  );
};

// --- (Resto de componentes BoxManager, TeamForm, UserProfile, BattleRecorder sin cambios mayores) ---

const BoxManager = ({ box, addToBox, deleteFromBox, pokemonList, onBack }) => {
  const [newMon, setNewMon] = useState('');
  const [selectedLeague, setSelectedLeague] = useState('Great League');

  const handleAdd = () => {
    if (!newMon) return;
    addToBox({
      species: newMon,
      league: selectedLeague,
      createdAt: serverTimestamp()
    });
    setNewMon('');
  };

  const boxByLeague = CONSTANTS.LEAGUES.reduce((acc, league) => {
    acc[league.value] = box.filter(b => b.league === league.value);
    return acc;
  }, {});

  return (
    <div className="animate-slide-up h-full flex flex-col">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-white font-bold text-lg flex items-center gap-2"><Package size={20} className="text-indigo-400"/> Mi Caja</h2>
        <button onClick={onBack} className="text-slate-400"><X size={20}/></button>
      </div>

      <div className="bg-slate-800 p-4 rounded-xl border border-slate-700 mb-6 shadow-lg">
        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Añadir Pokémon</h3>
        <div className="space-y-3">
          <div className="flex gap-2 overflow-x-auto pb-2 custom-scrollbar">
             {CONSTANTS.LEAGUES.map(l => (
               <button 
                 key={l.value}
                 onClick={() => setSelectedLeague(l.value)}
                 className={`whitespace-nowrap px-3 py-1 rounded-full text-xs border transition-all ${selectedLeague === l.value ? 'bg-indigo-600 border-indigo-400 text-white' : 'bg-slate-900 border-slate-700 text-slate-400'}`}
               >
                 {l.short}
               </button>
             ))}
          </div>
          <div className="flex gap-2">
            <div className="flex-1">
              <PokemonInput 
                value={newMon}
                onChange={setNewMon}
                list={pokemonList}
                placeholder={`Pokémon para ${selectedLeague}...`}
              />
            </div>
            <button onClick={handleAdd} disabled={!newMon} className="bg-indigo-600 hover:bg-indigo-500 text-white p-2 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed">
              <Plus size={20} />
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar space-y-6">
        {CONSTANTS.LEAGUES.map(league => {
          const mons = boxByLeague[league.value] || [];
          if (mons.length === 0) return null;

          return (
            <div key={league.value} className="animate-fade-in">
              <h4 className="text-xs font-bold text-indigo-400 uppercase mb-2 px-1">{league.label}</h4>
              <div className="grid grid-cols-3 gap-2">
                {mons.map(item => (
                  <div key={item.id} className="bg-slate-800 border border-slate-700 rounded-lg p-2 flex flex-col items-center relative group">
                    <button 
                      onClick={() => deleteFromBox(item.id)}
                      className="absolute top-1 right-1 text-slate-600 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Trash2 size={12} />
                    </button>
                    <PokemonAvatar name={item.species} size="md" />
                    <span className="text-[10px] font-medium text-slate-300 mt-1 truncate w-full text-center">{item.species}</span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const TeamForm = ({ onSave, onCancel, pokemonList, box }) => {
  const [name, setName] = useState('');
  const [league, setLeague] = useState('Great League');
  const [pokemon, setPokemon] = useState([
    { species: '', role: 'Lead' },
    { species: '', role: 'Switch' },
    { species: '', role: 'Closer' }
  ]);

  const updatePokemon = (idx, val) => {
    const newP = [...pokemon];
    newP[idx].species = val;
    setPokemon(newP);
  };

  const priorityList = box.filter(b => b.league === league).map(b => b.species);

  return (
    <div className="animate-slide-up bg-slate-900 p-5 rounded-xl border border-slate-700 h-full flex flex-col">
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-white font-bold text-lg">Nuevo Equipo</h3>
        <button onClick={onCancel} className="p-2 hover:bg-slate-800 rounded-full"><X size={20} className="text-slate-400" /></button>
      </div>
      
      <div className="space-y-6 flex-1 overflow-y-auto custom-scrollbar">
        <div>
          <label className="label-text">Nombre del Equipo</label>
          <input className="input-field" placeholder="Ej: Bastiodon Double Grass" value={name} onChange={e => setName(e.target.value)} />
        </div>

        <div>
           <label className="label-text">Liga</label>
           <div className="flex gap-2 overflow-x-auto pb-2 custom-scrollbar">
             {CONSTANTS.LEAGUES.map(l => (
               <button 
                 key={l.value}
                 onClick={() => setLeague(l.value)}
                 className={`tag-button ${league === l.value ? 'active' : ''}`}
               >
                 {l.label}
               </button>
             ))}
           </div>
        </div>

        <div className="space-y-4">
           <label className="label-text flex justify-between">
             <span>Alineación</span>
             <span className="text-[10px] text-amber-400 flex items-center gap-1"><Star size={10}/> Sugeridos de tu Caja</span>
           </label>
           {pokemon.map((p, i) => (
             <div key={i} className="flex items-center gap-3 bg-slate-800 p-3 rounded-lg border border-slate-700">
               <PokemonAvatar name={p.species} size="md" />
               <div className="flex-1">
                 <div className="text-[10px] text-indigo-400 uppercase font-bold mb-1">{p.role}</div>
                 <PokemonInput 
                   value={p.species} 
                   onChange={(val) => updatePokemon(i, val)}
                   list={pokemonList}
                   priorityList={priorityList}
                   placeholder="Buscar Pokémon..."
                 />
               </div>
             </div>
           ))}
        </div>
      </div>

      <div className="pt-4 mt-4 border-t border-slate-800">
        <button 
          onClick={() => onSave({ name, league, pokemon })} 
          disabled={!name || !pokemon[0].species}
          className="btn-primary w-full"
        >
          Guardar Equipo
        </button>
      </div>
    </div>
  );
};

const UserProfile = ({ user, stats, logout }) => {
  return (
    <div className="space-y-6 animate-slide-up">
      <div className="flex flex-col items-center py-6">
        <div className="w-20 h-20 bg-indigo-600 rounded-full flex items-center justify-center mb-3 shadow-lg shadow-indigo-600/20">
           <User size={32} className="text-white" />
        </div>
        <h2 className="text-white font-bold text-lg">Entrenador</h2>
        <p className="text-slate-500 text-xs font-mono bg-slate-900 px-2 py-1 rounded mt-1">ID: {user?.uid.slice(0,8)}...</p>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div className="bg-slate-800 p-3 rounded-lg text-center border border-slate-700">
           <div className="text-xs text-slate-400 uppercase font-bold">Total</div>
           <div className="text-xl font-white mt-1">{stats.total}</div>
        </div>
        <div className="bg-emerald-900/20 p-3 rounded-lg text-center border border-emerald-500/20">
           <div className="text-xs text-emerald-400 uppercase font-bold">Wins</div>
           <div className="text-xl text-emerald-100 mt-1">{stats.wins}</div>
        </div>
        <div className="bg-indigo-900/20 p-3 rounded-lg text-center border border-indigo-500/20">
           <div className="text-xs text-indigo-400 uppercase font-bold">WR %</div>
           <div className="text-xl text-indigo-100 mt-1">{stats.rate}%</div>
        </div>
      </div>
      
      <button onClick={logout} className="w-full p-4 bg-slate-800 text-red-400 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-slate-700 mt-4">
        <LogOut size={18} /> Cerrar Sesión
      </button>
    </div>
  );
};

const BattleRecorder = ({ teams, onSave, onCancel, pokemonList }) => {
  const [teamId, setTeamId] = useState(teams[0]?.id || '');
  const [opponents, setOpponents] = useState(['', '', '']);
  const [result, setResult] = useState(null);

  const currentTeam = teams.find(t => t.id === teamId);

  const handleSave = () => {
    if (!result || !currentTeam) return;
    onSave({
      myTeamId: teamId,
      myTeamSnapshot: currentTeam,
      league: currentTeam.league,
      opponentTeam: opponents.filter(o => o.trim().length > 0),
      result,
      timeline: [],
      createdAt: serverTimestamp()
    });
  };

  return (
    <div className="animate-slide-up h-full flex flex-col">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-white font-bold text-lg">Registrar Batalla</h2>
        <button onClick={onCancel}><X size={24} className="text-slate-400" /></button>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar space-y-6 pb-20">
        <section>
          <h3 className="label-text mb-2">Tu Equipo</h3>
          <div className="flex overflow-x-auto gap-3 snap-x pb-4">
            {teams.map(t => (
              <div 
                key={t.id} 
                onClick={() => setTeamId(t.id)}
                className={`snap-center shrink-0 w-[85%] p-3 rounded-xl border cursor-pointer transition-all relative overflow-hidden ${teamId === t.id ? 'bg-indigo-900/40 border-indigo-500 ring-1 ring-indigo-500' : 'bg-slate-800 border-slate-700 opacity-70'}`}
              >
                <div className="font-bold text-white text-sm mb-2 truncate">{t.name}</div>
                <div className="flex justify-between gap-2">
                  {t.pokemon.map((p, i) => (
                    <div key={i} className="flex flex-col items-center flex-1">
                      <PokemonAvatar name={p.species} size="md" />
                      <span className="text-[9px] text-slate-400 mt-1 w-full truncate text-center">{p.species}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h3 className="label-text mb-2">Equipo Rival</h3>
          <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 space-y-3">
             {opponents.map((opp, i) => (
               <div key={i} className="flex items-center gap-3">
                  <div className="w-6 text-center text-slate-500 text-xs font-bold">{i+1}</div>
                  <div className="flex-1">
                    <PokemonInput 
                      value={opp}
                      onChange={val => {
                        const newOpp = [...opponents];
                        newOpp[i] = val;
                        setOpponents(newOpp);
                      }}
                      list={pokemonList}
                      placeholder={i === 0 ? "Lead Rival" : "Backline"}
                    />
                  </div>
                  <PokemonAvatar name={opp} size="sm" className="bg-slate-900 border-slate-600" />
               </div>
             ))}
          </div>
        </section>

        <div className="grid grid-cols-3 gap-3">
          {[
            { id: 'win', icon: Trophy, label: 'Victoria', color: 'bg-emerald-600' },
            { id: 'loss', icon: Skull, label: 'Derrota', color: 'bg-red-600' },
            { id: 'tie', icon: null, label: 'Empate', color: 'bg-amber-600' }
          ].map(opt => (
            <button 
              key={opt.id}
              onClick={() => setResult(opt.id)}
              className={`p-4 rounded-xl flex flex-col items-center justify-center gap-2 transition-all ${result === opt.id ? `${opt.color} text-white shadow-lg scale-105` : 'bg-slate-800 text-slate-500 hover:bg-slate-700'}`}
            >
              {opt.icon ? <opt.icon size={24} /> : <span className="text-2xl font-mono font-bold">=</span>}
              <span className="text-[10px] font-bold uppercase">{opt.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="fixed bottom-0 left-0 w-full p-4 bg-slate-900/90 backdrop-blur border-t border-slate-800 z-20">
        <div className="max-w-md mx-auto">
           <button 
             onClick={handleSave}
             disabled={!result}
             className="btn-primary w-full py-3 text-lg shadow-xl"
           >
             Confirmar
           </button>
        </div>
      </div>
    </div>
  );
};

/* ===========================================================================
   LAYER 6: MAIN APP CONTROLLER
   =========================================================================== */

export default function GoBattleApp() {
  const { user, loading: authLoading, logout } = useAuth();
  const { teams, battles, box, addTeam, deleteTeam, addBattle, deleteBattle, addToBox, deleteFromBox } = useBattleData(user?.uid);
  const pokemonList = usePokemonList();
  
  const [currentView, setCurrentView] = useState('dashboard');

  const stats = useMemo(() => {
    const total = battles.length;
    const wins = battles.filter(b => b.result === 'win').length;
    const rate = total ? Math.round((wins / total) * 100) : 0;
    
    // 1. Stats por Liga
    const byLeague = battles.reduce((acc, b) => {
      const league = b.league || 'Unknown';
      if (!acc[league]) acc[league] = { total: 0, wins: 0 };
      acc[league].total++;
      if (b.result === 'win') acc[league].wins++;
      return acc;
    }, {});

    // 2. Stats por Equipo
    const byTeamRaw = battles.reduce((acc, b) => {
      const tid = b.myTeamId;
      if (!tid) return acc;
      if (!acc[tid]) {
        acc[tid] = { 
          id: tid,
          name: b.myTeamSnapshot?.name || 'Equipo Eliminado', 
          pokemon: b.myTeamSnapshot?.pokemon || [],
          total: 0, 
          wins: 0 
        };
      }
      acc[tid].total++;
      if (b.result === 'win') acc[tid].wins++;
      return acc;
    }, {});
    const rankedTeams = Object.values(byTeamRaw).sort((a, b) => b.wins - a.wins);

    // 3. META ANALYSIS (Deep Dive)
    const opponentStats = {}; 
    const myPokemonStats = {};

    battles.forEach(b => {
       const isWin = b.result === 'win';

       b.opponentTeam.forEach(mon => {
         if (!mon) return;
         const normName = mon.toLowerCase();
         if (!opponentStats[normName]) opponentStats[normName] = { name: mon, winsAgainst: 0, lossesAgainst: 0, total: 0 };
         opponentStats[normName].total++;
         if (isWin) opponentStats[normName].winsAgainst++;
         else if (b.result === 'loss') opponentStats[normName].lossesAgainst++;
       });

       b.myTeamSnapshot?.pokemon?.forEach(p => {
         if (!p.species) return;
         const normName = p.species.toLowerCase();
         if (!myPokemonStats[normName]) myPokemonStats[normName] = { name: p.species, winsWith: 0, lossesWith: 0, total: 0 };
         myPokemonStats[normName].total++;
         if (isWin) myPokemonStats[normName].winsWith++;
         else if (b.result === 'loss') myPokemonStats[normName].lossesWith++;
       });
    });

    const minSample = 2;

    const worstMatchups = Object.values(opponentStats)
      .filter(s => s.total >= minSample)
      .map(s => ({ ...s, percent: Math.round((s.lossesAgainst / s.total) * 100), relevantVal: s.lossesAgainst }))
      .sort((a, b) => b.percent - a.percent)
      .slice(0, 3);

    const bestMatchups = Object.values(opponentStats)
      .filter(s => s.total >= minSample)
      .map(s => ({ ...s, percent: Math.round((s.winsAgainst / s.total) * 100), relevantVal: s.winsAgainst }))
      .sort((a, b) => b.percent - a.percent)
      .slice(0, 3);

    const myMVP = Object.values(myPokemonStats)
      .filter(s => s.total >= minSample)
      .map(s => ({ ...s, percent: Math.round((s.winsWith / s.total) * 100), relevantVal: s.winsWith }))
      .sort((a, b) => b.percent - a.percent)
      .slice(0, 3);

    const myWeakLink = Object.values(myPokemonStats)
      .filter(s => s.total >= minSample)
      .map(s => ({ ...s, percent: Math.round((s.lossesWith / s.total) * 100), relevantVal: s.lossesWith }))
      .sort((a, b) => b.percent - a.percent)
      .slice(0, 3);

    const analysis = { worstMatchups, bestMatchups, myMVP, myWeakLink };

    return { total, wins, rate, byLeague, rankedTeams, analysis };
  }, [battles]);

  if (authLoading) return <div className="h-screen bg-slate-950 flex items-center justify-center text-indigo-500 animate-pulse font-mono">Cargando Sistema...</div>;
  // Ya no necesitamos un chequeo de 'user' aquí si authReady maneja el error de API Key

  return (
    <div className="flex flex-col h-screen bg-slate-950 text-slate-200 font-sans overflow-hidden">
      
      {/* Header */}
      {currentView !== 'recordBattle' && (
        <header className="px-4 py-3 bg-slate-900/80 backdrop-blur border-b border-slate-800 flex justify-between items-center z-10 sticky top-0">
          <div className="flex items-center gap-2" onClick={() => setCurrentView('dashboard')}>
            <div className="bg-indigo-600 p-1.5 rounded-lg shadow shadow-indigo-500/20">
              <Swords size={18} className="text-white" />
            </div>
            <h1 className="font-bold text-lg tracking-tight text-white">Go<span className="text-indigo-400">Tracker</span></h1>
          </div>
          <button onClick={() => setCurrentView('profile')} className="p-2 bg-slate-800 rounded-full border border-slate-700 text-slate-400 hover:text-white">
             <User size={18} />
          </button>
        </header>
      )}

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto custom-scrollbar px-4 py-2 max-w-md mx-auto w-full relative">
        <style>{`
          .custom-scrollbar::-webkit-scrollbar { width: 4px; height: 4px; }
          .custom-scrollbar::-webkit-scrollbar-thumb { background: #475569; border-radius: 4px; }
          .label-text { font-size: 0.75rem; font-weight: 700; text-transform: uppercase; color: #94a3b8; display: block; letter-spacing: 0.05em; }
          .input-field { width: 100%; background: #0f172a; border: 1px solid #334155; border-radius: 0.5rem; padding: 0.5rem 0.75rem; color: white; outline: none; transition: all; }
          .input-field:focus { border-color: #6366f1; }
          .btn-primary { background: #4f46e5; color: white; font-weight: 700; border-radius: 0.75rem; padding: 0.75rem; transition: all; }
          .btn-primary:disabled { opacity: 0.5; cursor: not-allowed; background: #334155; }
          .tag-button { white-space: nowrap; padding: 0.25rem 0.75rem; border-radius: 9999px; font-size: 0.75rem; border: 1px solid #334155; color: #94a3b8; background: #1e293b; transition: all; }
          .tag-button.active { background: #4f46e5; border-color: #818cf8; color: white; }
          .nav-btn { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 0.5rem; outline: none; cursor: pointer; }
          .no-scrollbar::-webkit-scrollbar { display: none; }
          .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        `}</style>

        {currentView === 'dashboard' && (
          <Dashboard stats={stats} battles={battles} onDeleteBattle={deleteBattle} setView={setCurrentView} />
        )}

        {currentView === 'createTeam' && (
          <TeamForm 
            pokemonList={pokemonList}
            box={box} 
            onSave={async (data) => { await addTeam(data); setCurrentView('dashboard'); }} 
            onCancel={() => setCurrentView('dashboard')} 
          />
        )}

        {currentView === 'recordBattle' && (
          <BattleRecorder 
            teams={teams}
            pokemonList={pokemonList}
            onSave={async (data) => { await addBattle(data); setCurrentView('dashboard'); }}
            onCancel={() => setCurrentView('dashboard')}
          />
        )}

        {currentView === 'box' && (
          <BoxManager 
            box={box}
            addToBox={addToBox}
            deleteFromBox={deleteFromBox}
            pokemonList={pokemonList}
            onBack={() => setCurrentView('dashboard')}
          />
        )}

        {currentView === 'profile' && (
           <UserProfile user={user} stats={stats} logout={logout} />
        )}

      </main>

      {/* Navigation Bar */}
      {currentView !== 'recordBattle' && (
        <nav className="fixed bottom-0 left-0 right-0 bg-slate-900/95 backdrop-blur border-t border-slate-800 z-30 pb-safe">
          <div className="flex justify-around items-center max-w-md mx-auto h-16 relative">
            
            <button onClick={() => setCurrentView('dashboard')} className={`nav-btn ${currentView === 'dashboard' ? 'text-indigo-400' : 'text-slate-500'}`}>
              <Activity size={20} />
              <span className="text-[10px] font-bold mt-1">Stats</span>
            </button>
            
            <button onClick={() => setCurrentView('createTeam')} className={`nav-btn ${currentView === 'createTeam' ? 'text-indigo-400' : 'text-slate-500'}`}>
              <Users size={20} />
              <span className="text-[10px] font-bold mt-1">Equipos</span>
            </button>

            <div className="relative -top-6">
               <button 
                 onClick={() => setCurrentView('recordBattle')} 
                 className="bg-indigo-600 hover:bg-indigo-500 text-white w-14 h-14 rounded-2xl shadow-lg shadow-indigo-500/30 border-4 border-slate-950 flex items-center justify-center transform transition-transform active:scale-95"
               >
                 <Plus size={28} strokeWidth={3} />
               </button>
            </div>

            <button onClick={() => setCurrentView('box')} className={`nav-btn ${currentView === 'box' ? 'text-indigo-400' : 'text-slate-500'}`}>
              <Package size={20} />
              <span className="text-[10px] font-bold mt-1">Caja</span>
            </button>
            
            <button onClick={() => setCurrentView('profile')} className={`nav-btn ${currentView === 'profile' ? 'text-indigo-400' : 'text-slate-500'}`}>
              <User size={20} />
              <span className="text-[10px] font-bold mt-1">Perfil</span>
            </button>
            
          </div>
        </nav>
      )}
    </div>
  );
}