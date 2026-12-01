// Synchronous SQLite adapter used by the preview server and API fixtures.
export function localD1(sql) {
  return {
    prepare(query) {
      const statement = sql.prepare(query);
      const returnsRows = /^\s*(?:SELECT|WITH)\b/i.test(query) || /\bRETURNING\b/i.test(query);
      function bind(...args) {
        return {
          bind,
          returnsRows,
          first: () => statement.get(...args) ?? null,
          all: () => ({ results: statement.all(...args) }),
          run() {
            const { changes } = statement.run(...args);
            return { meta: { changes }, changes };
          },
        };
      }
      return bind();
    },
    batch(statements) {
      sql.exec("BEGIN");
      try {
        const results = statements.map(statement =>
          statement.returnsRows ? statement.all() : statement.run());
        sql.exec("COMMIT");
        return results;
      } catch (error) {
        sql.exec("ROLLBACK");
        throw error;
      }
    },
  };
}
