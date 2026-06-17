const assert = require("node:assert/strict");
const fs = require("node:fs");
const Module = require("node:module");
const path = require("node:path");
const ts = require("typescript");

const root = path.resolve(__dirname, "..");
const storePath = path.join(root, "lib", "store.ts");
const schemaPath = path.join(root, "supabase-schema.sql");

const me = "00000000-0000-0000-0000-000000000001";
const other = "00000000-0000-0000-0000-000000000002";

function friendship(overrides = {}) {
  return {
    id: "friendship-1",
    requester_id: other,
    addressee_id: me,
    status: "pending",
    created_at: "2026-01-01T00:00:00Z",
    profiles: {
      id: other,
      username: "friend",
      avatar_url: null,
      created_at: "2026-01-01T00:00:00Z",
    },
    ...overrides,
  };
}

function makeMutationChain(result) {
  return {
    eq() {
      return this;
    },
    select() {
      return {
        single: async () => result,
      };
    },
  };
}

function loadStoreWithMockedSupabase(supabase) {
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
      return { supabase };
    }
    return Module.prototype.require.call(storeModule, request);
  };
  storeModule._compile(outputText, storePath);
  return storeModule.exports;
}

async function testDoesNotSendReverseDuplicateRequest() {
  const insertCalls = [];
  const supabase = {
    from(table) {
      assert.equal(table, "friendships");
      return {
        select() {
          return {
            eq() {
              return this;
            },
            order() {
              return Promise.resolve({ data: [], error: null });
            },
          };
        },
        insert(payload) {
          insertCalls.push(payload);
          return Promise.resolve({ error: null });
        },
      };
    },
    auth: {},
  };
  const { useAuthStore, useFriendsStore } = loadStoreWithMockedSupabase(supabase);

  useAuthStore.setState({ session: { user: { id: me } } });
  useFriendsStore.setState({
    friends: [],
    pendingIncoming: [friendship()],
    pendingOutgoing: [],
  });

  const result = await useFriendsStore.getState().sendRequest(other);

  assert.equal(result.error, "Friend request already pending");
  assert.deepEqual(insertCalls, []);
}

async function testFailedAcceptKeepsIncomingRequestVisible() {
  const supabase = {
    from(table) {
      assert.equal(table, "friendships");
      return {
        update(payload) {
          assert.deepEqual(payload, { status: "accepted" });
          return makeMutationChain({ error: { message: "RLS denied" } });
        },
      };
    },
    auth: {},
  };
  const { useAuthStore, useFriendsStore } = loadStoreWithMockedSupabase(supabase);

  useAuthStore.setState({ session: { user: { id: me } } });
  useFriendsStore.setState({
    friends: [],
    pendingIncoming: [friendship()],
    pendingOutgoing: [],
  });

  const result = await useFriendsStore.getState().acceptRequest("friendship-1");

  assert.equal(result.error, "RLS denied");
  assert.equal(useFriendsStore.getState().pendingIncoming.length, 1);
}

function testSchemaGuardsFriendshipPairs() {
  const schema = fs.readFileSync(schemaPath, "utf8");

  assert.match(
    schema,
    /check\s*\(\s*requester_id\s*<>\s*addressee_id\s*\)/i,
    "friendships should reject self-requests",
  );
  assert.match(
    schema,
    /create unique index friendships_pair_unique_idx[\s\S]*least\s*\(\s*requester_id\s*,\s*addressee_id\s*\)[\s\S]*greatest\s*\(\s*requester_id\s*,\s*addressee_id\s*\)/i,
    "friendships should enforce one row per unordered user pair",
  );
  assert.match(
    schema,
    /with check\s*\(\s*\(select auth\.uid\(\)\)\s*=\s*addressee_id[\s\S]*status\s*=\s*'accepted'[\s\S]*requester_id\s*<>\s*addressee_id/i,
    "accept policy should constrain the accepted row shape",
  );
  assert.match(
    schema,
    /create or replace function public\.guard_friendship_update\(\)[\s\S]*new\.requester_id\s*<>\s*old\.requester_id[\s\S]*old\.status\s*<>\s*'pending'[\s\S]*new\.status\s*<>\s*'accepted'[\s\S]*create trigger guard_friendship_update/i,
    "friendship updates should only accept existing pending requests",
  );
}

async function run() {
  await testDoesNotSendReverseDuplicateRequest();
  await testFailedAcceptKeepsIncomingRequestVisible();
  testSchemaGuardsFriendshipPairs();
  console.log("friends-store logic regression passed");
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
