/* ============================================================
   Skill & You — Chargeur de modèles 3D externes (.glb/.gltf)
   Si un modèle est fourni (assets/models/), il est chargé via
   GLTFLoader. En cas d'absence ou d'erreur, le modèle procédural
   de SYScene reste affiché : l'application ne casse jamais.
   ============================================================ */
window.SYModels = (function () {
  'use strict';

  /**
   * Tente de charger un modèle glTF.
   * @param {string} url Chemin relatif (ex. ./assets/models/pc-atelier.glb)
   * @param {function} onLoad Appelé avec le gltf chargé
   * @param {function} onError Appelé en cas d'absence ou d'erreur (fallback)
   * @returns {boolean} true si le chargement a été tenté
   */
  function tryLoad(url, onLoad, onError) {
    if (!url) {
      if (onError) onError(new Error('Aucun modèle configuré'));
      return false;
    }
    if (typeof THREE === 'undefined' || typeof THREE.GLTFLoader === 'undefined') {
      if (onError) onError(new Error('GLTFLoader indisponible'));
      return false;
    }
    const loader = new THREE.GLTFLoader();
    loader.load(
      url,
      function (gltf) { if (onLoad) onLoad(gltf); },
      undefined,
      function (err) { if (onError) onError(err); }
    );
    return true;
  }

  return { tryLoad: tryLoad };
})();
