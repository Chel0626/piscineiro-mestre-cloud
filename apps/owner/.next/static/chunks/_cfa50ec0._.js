(globalThis.TURBOPACK || (globalThis.TURBOPACK = [])).push([typeof document === "object" ? document.currentScript : undefined,
"[project]/packages/shared/supabase.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "createSupabaseClient",
    ()=>createSupabaseClient,
    "supabase",
    ()=>supabase
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$build$2f$polyfills$2f$process$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = /*#__PURE__*/ __turbopack_context__.i("[project]/node_modules/next/dist/build/polyfills/process.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$supabase$2f$supabase$2d$js$2f$dist$2f$index$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/node_modules/@supabase/supabase-js/dist/index.mjs [app-client] (ecmascript) <locals>");
;
const createSupabaseClient = function() {
    let supabaseUrl = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : ("TURBOPACK compile-time value", "https://pafbfgkncrfkrcjengot.supabase.co"), supabaseAnonKey = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : ("TURBOPACK compile-time value", "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBhZmJmZ2tuY3Jma3JjamVuZ290Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjczNDExMDcsImV4cCI6MjA4MjkxNzEwN30.s9LYYPj4jyrJj-AX-on9_dsupewcey2-Z54aUH-HyAg");
    console.log('Initializing Supabase Client with:', {
        url: supabaseUrl ? 'Set' : 'Missing',
        key: supabaseAnonKey ? 'Set' : 'Missing'
    });
    if (!supabaseUrl || !supabaseAnonKey) {
        console.error('Missing Supabase environment variables in shared config:', {
            url: !!supabaseUrl,
            key: !!supabaseAnonKey
        });
        throw new Error('Supabase URL and Anon Key are required.');
    }
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$supabase$2f$supabase$2d$js$2f$dist$2f$index$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__["createClient"])(supabaseUrl, supabaseAnonKey);
};
const supabase = ("TURBOPACK compile-time truthy", 1) ? createSupabaseClient() : "TURBOPACK unreachable";
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/packages/shared/src/hooks/useProductCatalog.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "useProductCatalog",
    ()=>useProductCatalog
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var _s = __turbopack_context__.k.signature();
'use client';
;
const DEFAULT_PRODUCTS = [
    // Produtos Químicos
    {
        id: 'clarificante',
        name: 'Clarificante',
        category: 'chemical',
        description: 'Para clarificar água turva'
    },
    {
        id: 'algicida',
        name: 'Algicida',
        category: 'chemical',
        description: 'Previne e elimina algas'
    },
    {
        id: 'cloro-granulado',
        name: 'Cloro Granulado',
        category: 'chemical',
        description: 'Desinfetante em grânulos'
    },
    {
        id: 'cloro-liquido',
        name: 'Cloro Líquido',
        category: 'chemical',
        description: 'Hipoclorito de sódio'
    },
    {
        id: 'cloro-pastilha',
        name: 'Cloro em Pastilha',
        category: 'chemical',
        description: 'Tricloro para dosagem automática'
    },
    {
        id: 'redutor-ph',
        name: 'Redutor de pH',
        category: 'chemical',
        description: 'Ácido muriático ou bissulfato'
    },
    {
        id: 'elevador-ph',
        name: 'Elevador de pH',
        category: 'chemical',
        description: 'Barrilha ou carbonato de sódio'
    },
    {
        id: 'elevador-alcalinidade',
        name: 'Elevador de Alcalinidade',
        category: 'chemical',
        description: 'Bicarbonato de sódio'
    },
    {
        id: 'anticalcario',
        name: 'Anticalcário',
        category: 'chemical',
        description: 'Previne incrustações de calcário'
    },
    {
        id: 'floculante',
        name: 'Floculante',
        category: 'chemical',
        description: 'Aglutina sujeira para filtração'
    },
    {
        id: 'sulfato-aluminio',
        name: 'Sulfato de Alumínio',
        category: 'chemical',
        description: 'Clarificante e floculante'
    },
    // Equipamentos e Manutenção
    {
        id: 'filtro-cartucho',
        name: 'Filtro Cartucho',
        category: 'equipment',
        description: 'Elemento filtrante descartável'
    },
    {
        id: 'areia-filtro',
        name: 'Areia para Filtro',
        category: 'equipment',
        description: 'Meio filtrante granular'
    },
    {
        id: 'vedacao-bomba',
        name: 'Vedação da Bomba',
        category: 'equipment',
        description: 'Reparo para vedação'
    },
    {
        id: 'cesta-skimmer',
        name: 'Cesta do Skimmer',
        category: 'equipment',
        description: 'Para retenção de detritos'
    },
    {
        id: 'aspirador',
        name: 'Aspirador Manual',
        category: 'equipment',
        description: 'Limpeza de fundo'
    },
    {
        id: 'escova',
        name: 'Escova para Piscina',
        category: 'maintenance',
        description: 'Limpeza de paredes e fundo'
    },
    {
        id: 'peneira',
        name: 'Peneira/Puçá',
        category: 'maintenance',
        description: 'Remoção de folhas e detritos'
    },
    {
        id: 'kit-teste',
        name: 'Kit de Teste',
        category: 'maintenance',
        description: 'Medição de pH e cloro'
    }
];
function useProductCatalog() {
    _s();
    const [catalog, setCatalog] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(DEFAULT_PRODUCTS);
    // Função para filtrar produtos por categoria
    const getProductsByCategory = (category)=>{
        return catalog.filter((product)=>product.category === category);
    };
    // Função para buscar produtos por nome
    const searchProducts = (searchTerm)=>{
        if (!searchTerm.trim()) return catalog;
        const term = searchTerm.toLowerCase();
        return catalog.filter((product)=>product.name.toLowerCase().includes(term) || product.description && product.description.toLowerCase().includes(term));
    };
    // Função para adicionar produto customizado ao catálogo (futuramente pode salvar no Firebase)
    const addCustomProduct = (name, category, description)=>{
        const customProduct = {
            id: "custom-".concat(Date.now()),
            name,
            category,
            description
        };
        setCatalog((prev)=>[
                ...prev,
                customProduct
            ]);
        return customProduct;
    };
    return {
        catalog,
        getProductsByCategory,
        searchProducts,
        addCustomProduct
    };
}
_s(useProductCatalog, "vT2aySXZQwwZTvliHYDYVdmfOnc=");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/packages/shared/src/utils/mappers.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "mapClientFromDB",
    ()=>mapClientFromDB,
    "mapClientToDB",
    ()=>mapClientToDB,
    "mapVisitFromDB",
    ()=>mapVisitFromDB,
    "mapVisitToDB",
    ()=>mapVisitToDB
]);
const mapClientFromDB = (data)=>({
        id: data.id,
        name: data.name,
        address: data.address || '',
        neighborhood: data.neighborhood || '',
        phone: data.phone || '',
        email: data.email || '',
        poolVolume: Number(data.pool_volume) || 0,
        serviceValue: Number(data.service_value) || 0,
        visitFrequency: data.visit_frequency || 'weekly',
        visitDay: data.visit_day || '',
        visitDays: Array.isArray(data.visit_days) && data.visit_days.length > 0 ? data.visit_days : data.visit_day ? [
            data.visit_day
        ] : [],
        filterModel: data.filter_model || '',
        filterSandKg: data.filter_sand_kg ? Number(data.filter_sand_kg) : undefined,
        lastSandChange: data.last_sand_change || undefined,
        nextSandChange: data.next_sand_change || undefined,
        contractStartDate: data.contract_start_date || undefined,
        paymentDueDate: data.payment_due_date || 10,
        type: data.type || 'residential',
        coordinates: data.coordinates || undefined,
        active: data.active !== false
    });
const mapClientToDB = (data, userId)=>({
        user_id: userId,
        name: data.name,
        address: data.address,
        neighborhood: data.neighborhood,
        phone: data.phone,
        email: data.email,
        pool_volume: data.poolVolume,
        service_value: data.serviceValue,
        visit_frequency: data.visitFrequency,
        visit_day: data.visitDay,
        visit_days: data.visitDays,
        filter_model: data.filterModel,
        filter_sand_kg: data.filterSandKg,
        last_sand_change: data.lastSandChange,
        next_sand_change: data.nextSandChange,
        contract_start_date: data.contractStartDate,
        payment_due_date: data.paymentDueDate,
        type: data.type,
        coordinates: data.coordinates
    });
const mapVisitFromDB = (data)=>({
        id: data.id,
        date: data.date,
        ph: Number(data.ph),
        cloro: Number(data.chlorine),
        alcalinidade: Number(data.alkalinity),
        notes: data.notes,
        productsUsed: data.products_used,
        imageUrl: data.image_url,
        timestamp: data.created_at
    });
const mapVisitToDB = (data, clientId, userId)=>({
        client_id: clientId,
        user_id: userId,
        date: data.date,
        ph: data.ph,
        chlorine: data.chlorine,
        alkalinity: data.alkalinity,
        notes: data.notes,
        products_used: data.productsUsed,
        image_url: data.imageUrl
    });
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/packages/shared/src/hooks/useRoutines.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "useRoutines",
    ()=>useRoutines
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$supabase$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/shared/supabase.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$src$2f$utils$2f$mappers$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/shared/src/utils/mappers.ts [app-client] (ecmascript)");
var _s = __turbopack_context__.k.signature();
'use client';
;
;
;
function useRoutines(tenantId, workerId) {
    _s();
    const [groupedClients, setGroupedClients] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])({});
    const [isLoading, setIsLoading] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(true);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "useRoutines.useEffect": ()=>{
            if (!tenantId) {
                setIsLoading(false);
                return;
            }
            const fetchClients = {
                "useRoutines.useEffect.fetchClients": async ()=>{
                    let query = __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$supabase$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('clients').select('*').eq('tenant_id', tenantId);
                    if (workerId) {
                        query = query.eq('worker_id', workerId);
                    }
                    const { data, error } = await query;
                    if (error) {
                        console.error("Erro ao buscar clientes para roteiros:", error);
                        setIsLoading(false);
                        return;
                    }
                    if (data) {
                        const clientsData = data.map(__TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$src$2f$utils$2f$mappers$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["mapClientFromDB"]);
                        const grouped = clientsData.reduce({
                            "useRoutines.useEffect.fetchClients.grouped": (acc, client)=>{
                                client.visitDays.forEach({
                                    "useRoutines.useEffect.fetchClients.grouped": (day)=>{
                                        if (!acc[day]) {
                                            acc[day] = [];
                                        }
                                        acc[day].push(client);
                                    }
                                }["useRoutines.useEffect.fetchClients.grouped"]);
                                return acc;
                            }
                        }["useRoutines.useEffect.fetchClients.grouped"], {});
                        setGroupedClients(grouped);
                    }
                    setIsLoading(false);
                }
            }["useRoutines.useEffect.fetchClients"];
            fetchClients();
        }
    }["useRoutines.useEffect"], [
        tenantId,
        workerId
    ]);
    return {
        groupedClients,
        isLoading
    };
}
_s(useRoutines, "Nri8rsIGgqKXr2bB/nbr2XORm8A=");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/packages/shared/src/hooks/useTemporaryReschedule.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "useTemporaryReschedule",
    ()=>useTemporaryReschedule
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$supabase$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/shared/supabase.ts [app-client] (ecmascript)");
var _s = __turbopack_context__.k.signature();
'use client';
;
;
function useTemporaryReschedule(tenantId, userId) {
    _s();
    const [reschedules, setReschedules] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])([]);
    const [isLoading, setIsLoading] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(false);
    const [error, setError] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(null);
    const fetchReschedules = async ()=>{
        if (!tenantId) {
            setReschedules([]);
            return;
        }
        const { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$supabase$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('temporary_reschedules').select('*').eq('tenant_id', tenantId);
        if (error) {
            console.error('Erro ao carregar reagendamentos:', error);
            setError('Erro ao carregar reagendamentos temporários');
            return;
        }
        const formatted = data.map((item)=>({
                id: item.id,
                clientId: item.client_id,
                clientName: item.client_name,
                originalDay: item.original_day,
                newDay: item.new_day,
                userId: item.user_id,
                createdAt: item.created_at
            }));
        setReschedules(formatted);
    };
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "useTemporaryReschedule.useEffect": ()=>{
            fetchReschedules();
        }
    }["useTemporaryReschedule.useEffect"], [
        tenantId
    ]);
    const rescheduleClient = async (clientId, clientName, originalDay, newDay)=>{
        setIsLoading(true);
        setError(null);
        try {
            if (!userId || !tenantId) throw new Error('Usuário não autenticado');
            const { error } = await __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$supabase$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('temporary_reschedules').insert({
                client_id: clientId,
                client_name: clientName,
                original_day: originalDay,
                new_day: newDay,
                user_id: userId,
                tenant_id: tenantId
            });
            if (error) throw error;
            await fetchReschedules();
            return {
                success: true
            };
        } catch (error) {
            console.error('Erro ao reagendar:', error);
            setError(error.message || 'Erro ao reagendar cliente');
            return {
                success: false,
                error: error.message
            };
        } finally{
            setIsLoading(false);
        }
    };
    const cancelReschedule = async (rescheduleId)=>{
        try {
            const { error } = await __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$supabase$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('temporary_reschedules').delete().eq('id', rescheduleId);
            if (error) throw error;
            setReschedules((prev)=>prev.filter((r)=>r.id !== rescheduleId));
            return {
                success: true
            };
        } catch (error) {
            console.error('Erro ao cancelar:', error);
            return {
                success: false,
                error: error.message
            };
        }
    };
    return {
        reschedules,
        isLoading,
        error,
        rescheduleClient,
        cancelReschedule,
        refetch: fetchReschedules
    };
}
_s(useTemporaryReschedule, "6C0hCxXC5BOLRqS2xvGFeHgOBXE=");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/packages/shared/src/hooks/useClientsData.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "useClientsData",
    ()=>useClientsData
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$supabase$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/shared/supabase.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$src$2f$utils$2f$mappers$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/shared/src/utils/mappers.ts [app-client] (ecmascript)");
var _s = __turbopack_context__.k.signature();
'use client';
;
;
;
function useClientsData(tenantId, userId) {
    _s();
    const [clients, setClients] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])([]);
    const [isLoading, setIsLoading] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(true);
    const [error, setError] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(null);
    const fetchClients = async ()=>{
        if (!tenantId) {
            setClients([]);
            setIsLoading(false);
            return;
        }
        setIsLoading(true);
        setError(null);
        const { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$supabase$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('clients').select('*').eq('tenant_id', tenantId).order('name');
        if (error) {
            console.error('Erro ao buscar clientes:', error);
            setError(error.message);
            setIsLoading(false);
            return;
        }
        if (data) {
            const mappedClients = data.map(__TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$src$2f$utils$2f$mappers$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["mapClientFromDB"]);
            setClients(mappedClients);
        }
        setIsLoading(false);
    };
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "useClientsData.useEffect": ()=>{
            fetchClients();
        }
    }["useClientsData.useEffect"], [
        tenantId
    ]);
    const createClient = async (data)=>{
        if (!tenantId || !userId) return {
            error: 'Missing tenant or user'
        };
        const dbData = {
            ...(0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$src$2f$utils$2f$mappers$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["mapClientToDB"])(data, userId),
            tenant_id: tenantId
        };
        const { data: newClient, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$supabase$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('clients').insert(dbData).select().single();
        if (error) return {
            error: error.message
        };
        await fetchClients();
        return {
            data: (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$src$2f$utils$2f$mappers$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["mapClientFromDB"])(newClient)
        };
    };
    const updateClient = async (id, data)=>{
        if (!tenantId || !userId) return {
            error: 'Missing tenant or user'
        };
        const dbData = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$src$2f$utils$2f$mappers$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["mapClientToDB"])(data, userId);
        const { data: updatedClient, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$supabase$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('clients').update(dbData).eq('id', id).select().single();
        if (error) return {
            error: error.message
        };
        await fetchClients();
        return {
            data: (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$src$2f$utils$2f$mappers$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["mapClientFromDB"])(updatedClient)
        };
    };
    const deleteClient = async (id)=>{
        const { error } = await __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$supabase$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('clients').delete().eq('id', id);
        if (error) return {
            error: error.message
        };
        await fetchClients();
        return {
            success: true
        };
    };
    return {
        clients,
        isLoading,
        error,
        createClient,
        updateClient,
        deleteClient,
        refetch: fetchClients
    };
}
_s(useClientsData, "sjju0nByCyeryKPzG9WwQk6mKPY=");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/packages/shared/src/hooks/useInvitations.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "useInvitations",
    ()=>useInvitations
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$supabase$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/shared/supabase.ts [app-client] (ecmascript)");
var _s = __turbopack_context__.k.signature();
;
;
function useInvitations(tenantId) {
    _s();
    const [invitations, setInvitations] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])([]);
    const [isLoading, setIsLoading] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(false);
    const [error, setError] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(null);
    const fetchInvitations = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useCallback"])({
        "useInvitations.useCallback[fetchInvitations]": async ()=>{
            if (!tenantId) return;
            setIsLoading(true);
            setError(null);
            try {
                const { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$supabase$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('invitations').select('*').eq('tenant_id', tenantId).order('created_at', {
                    ascending: false
                });
                if (error) throw error;
                setInvitations(data);
            } catch (err) {
                console.error('Error fetching invitations:', err);
                setError(err.message);
            } finally{
                setIsLoading(false);
            }
        }
    }["useInvitations.useCallback[fetchInvitations]"], [
        tenantId
    ]);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "useInvitations.useEffect": ()=>{
            fetchInvitations();
        }
    }["useInvitations.useEffect"], [
        fetchInvitations
    ]);
    const createInvitation = async function(email) {
        let role = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : 'worker';
        if (!tenantId) return {
            success: false,
            error: 'No tenant ID'
        };
        try {
            var _data_user;
            // Generate a random token (simple version)
            const token = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
            const { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$supabase$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('invitations').insert({
                tenant_id: tenantId,
                email,
                role,
                token,
                invited_by: (_data_user = (await __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$supabase$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].auth.getUser()).data.user) === null || _data_user === void 0 ? void 0 : _data_user.id
            }).select().single();
            if (error) throw error;
            setInvitations((prev)=>[
                    data,
                    ...prev
                ]);
            return {
                success: true,
                data
            };
        } catch (err) {
            console.error('Error creating invitation:', err);
            return {
                success: false,
                error: err.message
            };
        }
    };
    const cancelInvitation = async (id)=>{
        try {
            const { error } = await __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$supabase$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('invitations').delete().eq('id', id);
            if (error) throw error;
            setInvitations((prev)=>prev.filter((inv)=>inv.id !== id));
            return {
                success: true
            };
        } catch (err) {
            console.error('Error canceling invitation:', err);
            return {
                success: false,
                error: err.message
            };
        }
    };
    return {
        invitations,
        isLoading,
        error,
        fetchInvitations,
        createInvitation,
        cancelInvitation
    };
}
_s(useInvitations, "JPVDNfPNeGMcm9KZDw3zfDhxJ04=");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/packages/shared/src/validators/clientSchema.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "clientFormSchema",
    ()=>clientFormSchema,
    "legacyClientSchema",
    ()=>legacyClientSchema,
    "migrateClientData",
    ()=>migrateClientData
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$schemas$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/zod/v4/classic/schemas.js [app-client] (ecmascript)");
;
const clientFormSchema = __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$schemas$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["object"]({
    name: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$schemas$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["string"]().min(2, {
        message: 'O nome deve ter no mínimo 2 caracteres.'
    }),
    address: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$schemas$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["string"]().min(5, {
        message: 'O endereço parece muito curto.'
    }),
    neighborhood: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$schemas$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["string"]().min(2, {
        message: 'O bairro/condomínio parece muito curto.'
    }),
    phone: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$schemas$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["string"]().optional(),
    email: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$schemas$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["string"]().email({
        message: 'Email inválido'
    }).optional().or(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$schemas$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["literal"]('')),
    poolVolume: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$schemas$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["number"]().min(0, {
        message: 'O volume não pode ser negativo.'
    }),
    serviceValue: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$schemas$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["number"]().min(0, {
        message: 'O valor não pode ser negativo.'
    }),
    // Mudança: de visitDay para visitFrequency e visitDays
    visitFrequency: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$schemas$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["enum"]([
        'weekly',
        'biweekly'
    ], {
        message: "Por favor, selecione a frequência de visitas."
    }),
    visitDays: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$schemas$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["array"](__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$schemas$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["string"]()).min(1, {
        message: "Por favor, selecione pelo menos um dia da visita."
    }).max(2, {
        message: "Máximo de 2 dias por semana."
    }),
    paymentDueDate: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$schemas$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["number"]().min(1, {
        message: "O dia do vencimento deve ser um número."
    }).min(1, {
        message: "O dia deve ser entre 1 e 31."
    }).max(31, {
        message: "O dia deve ser entre 1 e 31."
    }),
    // Campo opcional para armazenar a ordem dos clientes em cada dia
    routeOrder: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$schemas$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["record"](__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$schemas$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["string"](), __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$schemas$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["number"]()).optional(),
    reajusteHistory: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$schemas$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["array"](__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$schemas$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["object"]({
        date: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$schemas$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["string"](),
        oldValue: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$schemas$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["number"](),
        newValue: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$schemas$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["number"](),
        diffValue: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$schemas$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["number"](),
        diffPercent: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$schemas$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["number"](),
        inflationIndex: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$schemas$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["number"]().nullable().optional(),
        reason: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$schemas$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["string"]().optional()
    })).optional(),
    // Campos do filtro (opcionais - nem toda piscina tem filtro)
    filterModel: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$schemas$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["string"]().optional().or(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$schemas$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["literal"]('')),
    // Simplificando ao máximo: aceita number ou undefined.
    // A conversão deve ser feita no componente (onChange) antes de chegar aqui.
    filterSandKg: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$schemas$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["number"]().optional(),
    lastSandChange: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$schemas$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["string"]().optional().or(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$schemas$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["literal"]('')),
    nextSandChange: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$schemas$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["string"]().optional().or(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$schemas$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["literal"]('')),
    // Data de início do contrato
    contractStartDate: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$schemas$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["string"]().optional(),
    // Tipo de cliente (ad-hoc ou monthly/undefined)
    type: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$schemas$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["string"]().optional(),
    coordinates: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$schemas$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["any"]().optional(),
    visitDay: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$schemas$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["string"]().optional(),
    // Worker assignment
    workerId: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$schemas$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["string"]().optional().nullable()
});
const legacyClientSchema = __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$schemas$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["object"]({
    name: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$schemas$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["string"](),
    address: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$schemas$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["string"](),
    neighborhood: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$schemas$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["string"](),
    phone: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$schemas$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["string"]().optional(),
    email: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$schemas$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["string"]().optional(),
    poolVolume: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$schemas$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["number"](),
    serviceValue: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$schemas$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["number"](),
    visitDay: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$schemas$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["string"](),
    paymentDueDate: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$zod$2f$v4$2f$classic$2f$schemas$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["number"]()
});
function migrateClientData(legacyData) {
    return {
        ...legacyData,
        visitFrequency: 'weekly',
        visitDays: [
            legacyData.visitDay
        ]
    };
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/packages/shared/src/auth/authService.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "authService",
    ()=>authService
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$supabase$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/shared/supabase.ts [app-client] (ecmascript)");
;
const authService = {
    async login (param) {
        let { email, password } = param;
        const { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$supabase$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].auth.signInWithPassword({
            email,
            password
        });
        if (error) throw error;
        let role = null;
        if (data.user) {
            const { data: memberData } = await __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$supabase$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('tenant_members').select('role').eq('user_id', data.user.id).single();
            if (memberData) {
                role = memberData.role;
            }
        }
        return {
            user: data.user,
            session: data.session,
            role
        };
    },
    async signup (param) {
        let { email, password, accountType, companyName, redirectTo } = param;
        const { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$supabase$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].auth.signUp({
            email,
            password,
            options: {
                emailRedirectTo: redirectTo,
                data: {
                    account_type: accountType,
                    company_name: accountType === 'company' ? companyName : null
                }
            }
        });
        if (error) throw error;
        return data;
    },
    async logout () {
        const { error } = await __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$supabase$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].auth.signOut();
        if (error) throw error;
    },
    async getCurrentUserRole (userId) {
        const { data: memberData } = await __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$supabase$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('tenant_members').select('role').eq('user_id', userId).single();
        return (memberData === null || memberData === void 0 ? void 0 : memberData.role) || null;
    }
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/packages/shared/index.ts [app-client] (ecmascript) <locals>", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "SHARED_CONSTANT",
    ()=>SHARED_CONSTANT
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$supabase$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/shared/supabase.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$src$2f$hooks$2f$useProductCatalog$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/shared/src/hooks/useProductCatalog.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$src$2f$hooks$2f$useRoutines$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/shared/src/hooks/useRoutines.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$src$2f$hooks$2f$useTemporaryReschedule$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/shared/src/hooks/useTemporaryReschedule.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$src$2f$hooks$2f$useClientsData$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/shared/src/hooks/useClientsData.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$src$2f$hooks$2f$useInvitations$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/shared/src/hooks/useInvitations.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$src$2f$validators$2f$clientSchema$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/shared/src/validators/clientSchema.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$src$2f$utils$2f$mappers$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/shared/src/utils/mappers.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$src$2f$auth$2f$authService$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/shared/src/auth/authService.ts [app-client] (ecmascript)");
;
;
;
;
;
;
;
;
;
const SHARED_CONSTANT = "Shared Value";
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/apps/owner/src/lib/supabase.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "supabase",
    ()=>supabase
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$index$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/packages/shared/index.ts [app-client] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$supabase$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/shared/supabase.ts [app-client] (ecmascript)");
;
const supabase = __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$shared$2f$supabase$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"];
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/apps/owner/src/context/AuthContext.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "AuthContextProvider",
    ()=>AuthContextProvider,
    "useAuth",
    ()=>useAuth
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$owner$2f$src$2f$lib$2f$supabase$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/apps/owner/src/lib/supabase.ts [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature(), _s1 = __turbopack_context__.k.signature();
'use client';
;
;
const AuthContext = /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["createContext"])({
    user: null,
    session: null,
    authLoading: true,
    tenant: null,
    role: null
});
function AuthContextProvider(param) {
    let { children } = param;
    _s();
    const [user, setUser] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(null);
    const [session, setSession] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(null);
    const [authLoading, setAuthLoading] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(true);
    const [tenant, setTenant] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(null);
    const [role, setRole] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(null);
    const fetchTenant = async (userId)=>{
        try {
            // Primeira tentativa: Buscar apenas os dados do membro (sem join complexo)
            // Usamos limit(1) em vez de single() para evitar erro 406 se houver duplicatas
            const { data: membersData, error: memberError } = await __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$owner$2f$src$2f$lib$2f$supabase$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('tenant_members').select('role, tenant_id').eq('user_id', userId).limit(1);
            if (memberError) {
                console.error('Erro ao buscar membro do tenant:', memberError);
                setRole(null);
                setTenant(null);
                return;
            }
            const memberData = membersData === null || membersData === void 0 ? void 0 : membersData[0];
            if (memberData) {
                setRole(memberData.role);
                // Segunda etapa: Buscar os dados do tenant separadamente
                const { data: tenantData, error: tenantError } = await __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$owner$2f$src$2f$lib$2f$supabase$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('tenants').select('*').eq('id', memberData.tenant_id).single();
                if (tenantError) {
                    console.error('Erro ao buscar dados do tenant:', tenantError);
                    // Mesmo sem dados do tenant, definimos o role para permitir redirecionamento
                    setTenant(null);
                } else {
                    setTenant(tenantData);
                }
            } else {
                console.log('Usuário sem tenant associado (memberData vazio).');
                setRole(null);
                setTenant(null);
            }
        } catch (error) {
            console.error('Exceção ao buscar tenant:', error);
        }
    };
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "AuthContextProvider.useEffect": ()=>{
            __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$owner$2f$src$2f$lib$2f$supabase$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].auth.getSession().then({
                "AuthContextProvider.useEffect": (param)=>{
                    let { data: { session } } = param;
                    setSession(session);
                    var _session_user;
                    setUser((_session_user = session === null || session === void 0 ? void 0 : session.user) !== null && _session_user !== void 0 ? _session_user : null);
                    if (session === null || session === void 0 ? void 0 : session.user) {
                        fetchTenant(session.user.id);
                    }
                    setAuthLoading(false);
                }
            }["AuthContextProvider.useEffect"]);
            const { data: { subscription } } = __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$owner$2f$src$2f$lib$2f$supabase$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].auth.onAuthStateChange({
                "AuthContextProvider.useEffect": (_event, session)=>{
                    setSession(session);
                    var _session_user;
                    setUser((_session_user = session === null || session === void 0 ? void 0 : session.user) !== null && _session_user !== void 0 ? _session_user : null);
                    if (session === null || session === void 0 ? void 0 : session.user) {
                        fetchTenant(session.user.id);
                    } else {
                        setTenant(null);
                        setRole(null);
                    }
                    setAuthLoading(false);
                }
            }["AuthContextProvider.useEffect"]);
            return ({
                "AuthContextProvider.useEffect": ()=>subscription.unsubscribe()
            })["AuthContextProvider.useEffect"];
        }
    }["AuthContextProvider.useEffect"], []);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(AuthContext.Provider, {
        value: {
            user,
            session,
            authLoading,
            tenant,
            role
        },
        children: children
    }, void 0, false, {
        fileName: "[project]/apps/owner/src/context/AuthContext.tsx",
        lineNumber: 105,
        columnNumber: 5
    }, this);
}
_s(AuthContextProvider, "i/+bhzAVule7QozTW3CSjR1aVko=");
_c = AuthContextProvider;
const useAuth = ()=>{
    _s1();
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useContext"])(AuthContext);
};
_s1(useAuth, "gDsCjeeItUuvgOWf1v4qoK9RF6k=");
var _c;
__turbopack_context__.k.register(_c, "AuthContextProvider");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
]);

//# sourceMappingURL=_cfa50ec0._.js.map