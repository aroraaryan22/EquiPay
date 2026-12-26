import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import express from "express";

process.env.DATABASE_PATH = ":memory:";
const { default: configure } = await import("../src/lib/express.js");
const { splitEvenly } = await import("../src/api/routes/expenses.js");

let server, url;
before(async () => {
    const app = express();
    configure({ app });
    await new Promise((resolve) => { server = app.listen(0, resolve); });
    url = `http://localhost:${server.address().port}/api`;
});
after(() => server.close());

const get = async (path) => (await fetch(url + path)).json();
const send = async (method, path, body) => {
    const response = await fetch(url + path, {
        method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    return { status: response.status, body: await response.json() };
};
const balances = async (group) =>
    Object.fromEntries((await get(`/expenses?group_id=${group}`)).map((e) => [e.user_id, e.balance]));

test("shares add up to the exact total", () => {
    assert.deepEqual(splitEvenly(100, 3), [33.34, 33.33, 33.33]);
    assert.deepEqual(splitEvenly(0.05, 2), [0.03, 0.02]);
});

test("an expense is split, paid off and deleted", async () => {
    const group = (await send("POST", "/groups", { name: "Roommates", members: [1, 2, 3] })).body.id;
    const expense = (await send("POST", "/expenses", { name: "Coffee", total: 100, user_id: 1, group_id: group })).body.id;
    assert.deepEqual(await balances(group), { 1: 66.66, 2: 33.33, 3: 33.33 });

    const share = (await get(`/expenses?user_id=2&group_id=${group}`))[0];
    assert.equal((await send("POST", "/expenses/pay", { expense_id: share.id, amount: 50 })).status, 400);
    assert.equal((await send("POST", "/expenses/pay", { expense_id: expense, amount: 5 })).status, 400);
    const paid = await send("POST", "/expenses/pay", { expense_id: share.id, amount: 33.33 });
    assert.equal(paid.status, 200, JSON.stringify([paid.body, share]));
    assert.deepEqual(await balances(group), { 1: 33.33, 2: 0, 3: 33.33 });

    await send("DELETE", "/expenses", { id: expense });
    assert.deepEqual(await balances(group), {});
});
