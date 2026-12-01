"use strict";

// BLACK FORGE — rodapé PADRÃO do site.
// Como usar:  <div id="site-footer"></div>  +  <script src="./site-footer.js" defer></script>
// Dados da empresa: mantenha iguais aos das políticas legais.
// Contém dois detalhes do mascote (ver gato.js): olhos no canto e o "guardião" escondido.
(() => {
	const lugar = document.getElementById("site-footer");
	if (!lugar) return;
	const ano = new Date().getFullYear();
	// Na página da BALCKER (body.bk) o mascote não aparece: logo em texto, sem olhos nem gato escondido.
	const semGato = document.body.classList.contains("bk");
	const logo = semGato
		? '<span class="fx-brand-word fx-footer-word">BLACK FORGE</span>'
		: '<img src="marca/blackforge-logo-oficial-240.webp" srcset="marca/blackforge-logo-oficial-240.webp 240w, marca/blackforge-logo-oficial-360.webp 360w" sizes="140px" alt="BLACK FORGE" width="140" height="140" loading="lazy">';
	const gato = semGato ? "" : `
    <button class="bf-hidden-cat" type="button" aria-label="Um gato está escondido aqui">
      <svg viewBox="0 0 44 22" aria-hidden="true"><path d="M4 22C4 14 7 9 10 6L9 0l6 4c2-.6 4.2-.9 7-.9s5 .3 7 .9l6-4-1 6c3 3 6 8 6 16Z"/><ellipse cx="16" cy="14" rx="2.4" ry="1.3" fill="#d9d08f"/><ellipse cx="28" cy="14" rx="2.4" ry="1.3" fill="#d9d08f"/></svg>
    </button>`;
	const olhos = semGato ? "" : '<span class="bf-eyes" aria-hidden="true"><i class="bf-eye"></i><i class="bf-eye"></i></span>';
	lugar.outerHTML = `
<footer class="footer fx-footer">
  <div class="fx-footer-top">
    <div class="fx-footer-brand">
      <a class="fx-footer-logo" href="index.html" aria-label="BLACK FORGE — página inicial">${logo}</a>
      <p class="fx-footer-claim">Moda alternativa para quem vive fora do óbvio.</p>
      <p class="fx-footer-text">Gothic, grunge, punk e streetwear alternativo. Uma marca brasileira para quem escolhe o próprio caminho.</p>
    </div>
    <nav class="fx-footer-col" aria-label="Loja">
      <h2>LOJA</h2>
      <a href="produtos.html?ordem=novos">Novidades</a>
      <a href="produtos.html?estilo=gothic">Gothic</a>
      <a href="produtos.html?estilo=grunge">Grunge</a>
      <a href="produtos.html?estilo=punk">Punk</a>
      <a href="produtos.html?estilo=streetwear">Streetwear</a>
      <a href="balcker.html">BALCKER <small>nova coleção</small></a>
    </nav>
    <nav class="fx-footer-col" aria-label="Ajuda e políticas">
      <h2>AJUDA</h2>
      <a href="index.html#duvidas">Dúvidas frequentes</a>
      <a href="politica-entrega.html">Entregas e frete</a>
      <a href="trocas-devolucoes.html">Trocas e devoluções</a>
      <a href="termos-de-compra.html">Termos de compra</a>
      <a href="politica-privacidade.html">Privacidade e dados</a>
      <button class="bf-cookie-link" data-bf-cookie-settings type="button">Configurar cookies</button>
    </nav>
    <div class="fx-footer-col">
      <h2>ATENDIMENTO</h2>
      <a href="mailto:blackforge.oficial@gmail.com">blackforge.oficial@gmail.com</a>
      <a href="https://wa.me/5549991729078" rel="noopener noreferrer" target="_blank">WhatsApp (49) 99172-9078</a>
      <a href="pedido.html">Carrinho e pedido</a>
      <p class="fx-footer-note">Nunca envie dados completos do cartão nem senhas por mensagem.</p>
    </div>
  </div>
  <div class="fx-footer-legal" aria-label="Dados da empresa">
    <span><strong>BLACK FORGE</strong> · Razão social: 69.794.125 TATIANE APARECIDA BALCKER POLUCENO · CNPJ: 69.794.125/0001-37</span>
    <span>Endereço comercial: 10A Rua Sebastiana Coelho Avila de Souza, nº 287, Cond. Bom Jesus, bairro Poco Rico, Otacílio Costa/SC, CEP 88540-000</span>
  </div>
  <div class="fx-footer-bottom">${gato}
    <span>© ${ano} BLACK FORGE</span>
    <span>PAGAMENTO PROCESSADO PELA STRIPE</span>
    <a href="#topo">VOLTAR AO TOPO ↑</a>
  </div>
  ${olhos}
</footer>`;
})();
