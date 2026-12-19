export function mountGate(root, onOk) {
  root.innerHTML = `<div class="gate"><div class="gbox">
    <img src="icon.svg" alt="" width="88" height="88">
    <h1>Beat the Casino</h1>
    <p>Un entraîneur pour apprendre la stratégie de base et le comptage de cartes.</p>
    <ul>
      <li>Tout se joue avec de l’<b>argent fictif</b>. Rien ne se gagne ni ne s’échange.</li>
      <li>La stratégie et le comptage réduisent l’avantage du casino, mais ne garantissent aucun gain.</li>
      <li>N’utilise jamais ton téléphone pour compter à une vraie table : c’est interdit dans beaucoup de casinos et illégal à certains endroits.</li>
    </ul>
    <button class="deal" id="gOk">J’ai 18 ans ou plus · Commencer</button>
    <p class="small">Si le jeu devient un problème pour toi, parles-en : Jeu : aide et référence, 1 800 461-0140 (Québec).</p>
  </div></div>`;
  root.querySelector('#gOk').addEventListener('click', onOk);
}
