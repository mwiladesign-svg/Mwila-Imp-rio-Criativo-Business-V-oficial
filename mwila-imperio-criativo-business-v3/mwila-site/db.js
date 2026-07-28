/* ============================================================
   MWILA IMPÉRIO CRIATIVO BUSINESS — Camada de dados (Supabase)
   ============================================================
   1) Cria um projeto em https://supabase.com
   2) Corre schema.sql no SQL Editor do teu projeto
   3) Copia o Project URL e a anon public key (Project Settings → API)
      e cola-os aqui em baixo.
   ============================================================ */

const SUPABASE_URL = 'COLA_AQUI_O_TEU_PROJECT_URL';
const SUPABASE_ANON_KEY = 'COLA_AQUI_A_TUA_ANON_PUBLIC_KEY';

const supabaseClient = (SUPABASE_URL.startsWith('http'))
  ? supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

function dbNotConfigured(){
  if(!supabaseClient){
    console.error('Supabase não está configurado. Edita db.js e cola o URL + a anon key do teu projeto.');
    if(typeof showToast === 'function'){
      showToast('Base de dados não configurada — vê db.js', 'error');
    }
    return true;
  }
  return false;
}

/* ============================================================
   AUTENTICAÇÃO
   ============================================================ */
const Auth = {
  async signUp({ email, password, companyName, companyNif, fullName, phone }){
    if(dbNotConfigured()) throw new Error('DB não configurado');
    const { data, error } = await supabaseClient.auth.signUp({
      email, password,
      options: { data: { company_name: companyName, company_nif: companyNif || null, full_name: fullName, phone } }
    });
    if(error) throw error;
    return data;
  },

  async signIn({ email, password }){
    if(dbNotConfigured()) throw new Error('DB não configurado');
    const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
    if(error) throw error;
    return data;
  },

  async signOut(){
    if(!supabaseClient) return;
    await supabaseClient.auth.signOut();
  },

  async getSession(){
    if(!supabaseClient) return null;
    const { data } = await supabaseClient.auth.getSession();
    return data.session;
  },

  async requireSession(){
    const session = await this.getSession();
    if(!session){
      window.location.href = 'index.html';
      return null;
    }
    return session;
  },

  async currentProfile(){
    const session = await this.getSession();
    if(!session) return null;
    const { data, error } = await supabaseClient
      .from('profiles')
      .select('*, companies(name, nif)')
      .eq('id', session.user.id)
      .single();
    if(error){ console.error(error); return null; }
    return { ...data, email: session.user.email };
  }
};

/* ============================================================
   CLIENTES
   ============================================================ */
const ClientsAPI = {
  async list(){
    const { data, error } = await supabaseClient
      .from('clients')
      .select('*, projects(id, name, value, status), payments(id, amount, method, status, paid_at)')
      .order('created_at', { ascending: false });
    if(error) throw error;
    return data;
  },

  async create(fields){
    const profile = await Auth.currentProfile();
    const { data, error } = await supabaseClient
      .from('clients')
      .insert({ ...fields, company_id: profile.company_id })
      .select().single();
    if(error) throw error;
    return data;
  },

  async update(id, fields){
    const { data, error } = await supabaseClient
      .from('clients')
      .update({ ...fields, updated_at: new Date().toISOString() })
      .eq('id', id).select().single();
    if(error) throw error;
    return data;
  },

  async archive(id){
    return this.update(id, { status: 'inativo' });
  },

  async remove(id){
    const { error } = await supabaseClient.from('clients').delete().eq('id', id);
    if(error) throw error;
  }
};

/* ============================================================
   PROJETOS
   ============================================================ */
const ProjectsAPI = {
  async list(){
    const { data, error } = await supabaseClient
      .from('projects')
      .select('*, clients(id, name, company)')
      .order('created_at', { ascending: false });
    if(error) throw error;
    return data;
  },

  async create(fields){
    const profile = await Auth.currentProfile();
    const { data, error } = await supabaseClient
      .from('projects')
      .insert({ ...fields, company_id: profile.company_id })
      .select('*, clients(id, name, company)').single();
    if(error) throw error;
    return data;
  },

  async update(id, fields){
    const { data, error } = await supabaseClient
      .from('projects')
      .update({ ...fields, updated_at: new Date().toISOString() })
      .eq('id', id).select('*, clients(id, name, company)').single();
    if(error) throw error;
    return data;
  },

  async remove(id){
    const { error } = await supabaseClient.from('projects').delete().eq('id', id);
    if(error) throw error;
  }
};

/* ============================================================
   PAGAMENTOS
   ============================================================ */
const PaymentsAPI = {
  async list(){
    const { data, error } = await supabaseClient
      .from('payments')
      .select('*, clients(id, name, company), projects(id, name)')
      .order('paid_at', { ascending: false });
    if(error) throw error;
    return data;
  },

  async listByClient(clientId){
    const { data, error } = await supabaseClient
      .from('payments').select('*').eq('client_id', clientId)
      .order('paid_at', { ascending: false });
    if(error) throw error;
    return data;
  },

  async create(fields){
    const profile = await Auth.currentProfile();
    const { data, error } = await supabaseClient
      .from('payments')
      .insert({ ...fields, company_id: profile.company_id })
      .select('*, clients(id, name, company), projects(id, name)').single();
    if(error) throw error;
    return data;
  },

  async update(id, fields){
    const { data, error } = await supabaseClient
      .from('payments')
      .update(fields)
      .eq('id', id).select('*, clients(id, name, company), projects(id, name)').single();
    if(error) throw error;
    return data;
  },

  async remove(id){
    const { error } = await supabaseClient.from('payments').delete().eq('id', id);
    if(error) throw error;
  }
};

/* ============================================================
   KPIs para o Dashboard
   ============================================================ */
const DashboardAPI = {
  async summary(){
    const [{ data: clients }, { data: projects }, { data: payments }] = await Promise.all([
      supabaseClient.from('clients').select('id, status'),
      supabaseClient.from('projects').select('id, value, status'),
      supabaseClient.from('payments').select('amount, method, paid_at, status')
    ]);

    const now = new Date();
    const thisMonth = payments?.filter(p => {
      const d = new Date(p.paid_at);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }) || [];

    const revenue = thisMonth.reduce((s,p) => s + Number(p.amount), 0);
    const pendingValue = (projects || [])
      .filter(p => !['Concluído','Cancelado'].includes(p.status))
      .reduce((s,p) => s + Number(p.value), 0);
    const overdueClients = (clients || []).filter(c => c.status === 'atraso').length;

    const byMethod = {};
    thisMonth.forEach(p => { byMethod[p.method] = (byMethod[p.method]||0) + Number(p.amount); });

    return {
      clientsTotal: clients?.length || 0,
      projectsTotal: projects?.length || 0,
      revenueThisMonth: revenue,
      pendingValue,
      overdueClients,
      paymentsByMethod: byMethod
    };
  }
};
