const assert = require("node:assert/strict");
const fs = require("node:fs");
const Module = require("node:module");
const path = require("node:path");
const ts = require("typescript");

const root = path.resolve(__dirname, "..");
const storePath = path.join(root, "lib", "store.ts");

function loadStoreWithMockedSupabase() {
  const source = fs.readFileSync(storePath, "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      esModuleInterop: true,
      jsx: ts.JsxEmit.ReactJSX,
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
    fileName: storePath,
  });

  const storeModule = new Module(storePath, module.parent);
  storeModule.filename = storePath;
  storeModule.paths = Module._nodeModulePaths(path.dirname(storePath));
  storeModule.require = (request) => {
    if (request === "./supabase") {
      return {
        supabase: {
          from() {
            throw new Error("Supabase should not be queried without a session");
          },
          auth: {
            signInWithPassword: async () => ({ error: null }),
            signUp: async () => ({ data: { session: null }, error: null }),
            signOut: async () => ({ error: null }),
          },
        },
      };
    }
    return Module.prototype.require.call(storeModule, request);
  };
  storeModule._compile(outputText, storePath);
  return storeModule.exports;
}

async function run() {
  const { useAuthStore, useFriendsStore } = loadStoreWithMockedSupabase();

  useAuthStore.setState({ session: null, loading: true });
  useFriendsStore.getState().reset();

  await useFriendsStore.getState().fetchFriends();
  assert.equal(
    useFriendsStore.getState().loadingFriends,
    false,
    "fetchFriends must settle loading when auth has not restored a session",
  );

  await useFriendsStore.getState().fetchPendingIncoming();
  assert.equal(
    useFriendsStore.getState().loadingPending,
    false,
    "fetchPendingIncoming must settle loading when auth has not restored a session",
  );

  await useFriendsStore.getState().searchUsers("alice");
  assert.equal(
    useFriendsStore.getState().searching,
    false,
    "searchUsers must settle searching when auth has not restored a session",
  );
  assert.deepEqual(
    useFriendsStore.getState().searchResults,
    [],
    "searchUsers should keep results empty without a session",
  );
}

run()
  .then(() => {
    console.log("friends-store auth timing regression passed");
  })
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
