/* =====================================================================
   GRUPO SERRA MODA — INICIAR O APP
   (este arquivo é carregado por último)
   ===================================================================== */


/* =====================================================================
   BLOCO 01 — LINK DE INDICAÇÃO DO AFILIADO
   Ex.: .../app/?ref=JOAO10  → o código já vem preenchido no cadastro
   ===================================================================== */
(() => {
  const ref = new URLSearchParams(location.search).get('ref');
  if (ref) localStorage.setItem('serramoda-indicacao', ref.toUpperCase());
})();


/* =====================================================================
   BLOCO 02 — ACOMPANHA LOGIN, LOGOUT E LINK DE NOVA SENHA
   ===================================================================== */
SM.db.auth.onAuthStateChange((evento, sessao) => {
  if (evento === 'PASSWORD_RECOVERY') {
    SM.estado.usuario = sessao?.user || null;
    setTimeout(() => SM.telaEntrada(SM.$('#tela'), 'nova'), 0);
    return;
  }
  const antes = SM.estado.usuario?.id;
  SM.estado.usuario = sessao?.user || null;
  if (evento === 'SIGNED_IN' && antes !== SM.estado.usuario?.id) setTimeout(SM.aoEntrar, 0);
  if (evento === 'SIGNED_OUT') { SM.estado.lojista = null; setTimeout(SM.mostrarTela, 0); }
});


/* =====================================================================
   BLOCO 03 — PRIMEIRA CARGA
   ===================================================================== */
(async () => {
  const { data } = await SM.db.auth.getSession();
  if (location.hash.includes('type=recovery')) return; // a tela de nova senha abre pelo bloco 02
  SM.estado.usuario = data.session?.user || null;
  if (SM.estado.usuario) await SM.aoEntrar();
  else SM.mostrarTela();
})();
