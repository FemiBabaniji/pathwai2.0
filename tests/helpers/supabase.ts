type QueryState = {
  table: string;
  action: "select" | "insert" | "update" | "delete" | "upsert";
  values?: unknown;
  filters: Array<{ op: string; column?: string; value?: unknown }>;
};

type QueryResult = {
  data?: unknown;
  error?: unknown;
};

type Resolver = (state: QueryState) => QueryResult | Promise<QueryResult>;
type RpcState = {
  fn: string;
  args: unknown;
};
type RpcResolver = (state: RpcState) => QueryResult | Promise<QueryResult>;

export function createSupabaseMock(resolver: Resolver, rpcResolver?: RpcResolver) {
  const queries: QueryState[] = [];
  const rpcCalls: RpcState[] = [];

  function createBuilder(table: string) {
    const state: QueryState = {
      table,
      action: "select",
      filters: [],
    };

    const resolve = async () => {
      queries.push({ ...state, filters: [...state.filters] });
      return resolver({ ...state, filters: [...state.filters] });
    };

    const builder = {
      select(columns?: string) {
        void columns;
        if (state.action === "select") {
          state.action = "select";
        }
        return builder;
      },
      insert(values: unknown) {
        state.action = "insert";
        state.values = values;
        return builder;
      },
      upsert(values: unknown) {
        state.action = "upsert";
        state.values = values;
        return builder;
      },
      update(values: unknown) {
        state.action = "update";
        state.values = values;
        return builder;
      },
      delete() {
        state.action = "delete";
        return builder;
      },
      eq(column: string, value: unknown) {
        state.filters.push({ op: "eq", column, value });
        return builder;
      },
      gt(column: string, value: unknown) {
        state.filters.push({ op: "gt", column, value });
        return builder;
      },
      gte(column: string, value: unknown) {
        state.filters.push({ op: "gte", column, value });
        return builder;
      },
      in(column: string, value: unknown) {
        state.filters.push({ op: "in", column, value });
        return builder;
      },
      lt(column: string, value: unknown) {
        state.filters.push({ op: "lt", column, value });
        return builder;
      },
      lte(column: string, value: unknown) {
        state.filters.push({ op: "lte", column, value });
        return builder;
      },
      contains(column: string, value: unknown) {
        state.filters.push({ op: "contains", column, value });
        return builder;
      },
      not(column: string, operator: string, value: unknown) {
        state.filters.push({ op: "not", column, value: { operator, value } });
        return builder;
      },
      is(column: string, value: unknown) {
        state.filters.push({ op: "is", column, value });
        return builder;
      },
      neq(column: string, value: unknown) {
        state.filters.push({ op: "neq", column, value });
        return builder;
      },
      or(value: string) {
        state.filters.push({ op: "or", value });
        return builder;
      },
      ilike(column: string, value: unknown) {
        state.filters.push({ op: "ilike", column, value });
        return builder;
      },
      like(column: string, value: unknown) {
        state.filters.push({ op: "like", column, value });
        return builder;
      },
      order(column: string, options?: unknown) {
        void column;
        void options;
        return builder;
      },
      limit(value: number) {
        void value;
        return builder;
      },
      single() {
        return resolve();
      },
      maybeSingle() {
        return resolve();
      },
      then(onFulfilled: (value: QueryResult) => unknown, onRejected?: (reason: unknown) => unknown) {
        return resolve().then(onFulfilled, onRejected);
      },
    };

    return builder;
  }

  return {
    queries,
    rpcCalls,
    from(table: string) {
      return createBuilder(table);
    },
    rpc: async (fn: string, args: unknown) => {
      const state = { fn, args };
      rpcCalls.push(state);
      if (!rpcResolver) {
        return { data: null, error: null };
      }
      return rpcResolver(state);
    },
    storage: {
      from() {
        return {
          upload: async () => ({ error: null }),
          getPublicUrl: () => ({ data: { publicUrl: "http://localhost/file" } }),
        };
      },
    },
  };
}

export function findQuery(
  queries: QueryState[],
  table: string,
  action: QueryState["action"],
  predicate?: (query: QueryState) => boolean,
) {
  return queries.find((query) => (
    query.table === table
    && query.action === action
    && (predicate ? predicate(query) : true)
  ));
}

export function findRpcCall(
  rpcCalls: RpcState[],
  fn: string,
  predicate?: (rpcCall: RpcState) => boolean,
) {
  return rpcCalls.find((rpcCall) => (
    rpcCall.fn === fn
    && (predicate ? predicate(rpcCall) : true)
  ));
}
