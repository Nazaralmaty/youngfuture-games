window.DB = (function () {
  function ok(v) { return Promise.resolve(v); }
  return { enter: ok, saveProfile: ok, saveStep: ok, deleteMe: ok };
})();
