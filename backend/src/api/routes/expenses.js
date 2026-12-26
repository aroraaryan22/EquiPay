import { Router } from "express";
import Database from "../../lib/database.js";

const route = Router();
export default (app) => {
    app.use("/expenses", route);
    // GET ALL EXPENSES
    //      or
    //  'id' as a query
    // you can use any combination of the quiries to filter your request
    route.get("/", async (req, res) => {
        try {
            // Retrieve Query Details from request
            const { user_id, group_id } = req.query;
    
            // Add user_id to the filter condition
            const filterCondition = { 
                user_id: user_id ? user_id : "*",  // Include user_id in the filter
                group_id: group_id ? group_id : "*",   
            };
    
            res.json(await Database.getEntries('expenses', filterCondition));
        } catch (error) {
            res.status(500).json({ message: "Failure to retrieve EXPENSE data", error: error });
        }
    });

    // Create an expense, and one share for every other member of the group.
    // The person who paid keeps their own equal share, so the balance they
    // are owed is the total of everyone else's shares.
    route.post("/", async (req, res) => {
        try {
            const { name, notes, total, user_id, group_id, created_at } = req.body;
            const members = await Database.getEntries("user_groups", { group_id });
            const debtors = members.filter((member) => member.user_id !== user_id);
            if (!(total > 0) || debtors.length === 0 || debtors.length === members.length) {
                return res.status(400).json({ message: "An expense needs a positive total, and a payer who shares the group with someone" });
            }
            const shares = splitEvenly(total, members.length).slice(1);
            const owed = toDollars(shares.reduce((sum, share) => sum + toCents(share), 0));
            const base = { name, notes, group_id, ...(created_at ? { created_at } : {}) };

            const entryID = await Database.insertEntry("expenses", { ...base, total, balance: owed, user_id });
            for (const [index, debtor] of debtors.entries()) {
                await Database.insertEntry("expenses", {
                    ...base,
                    total: shares[index],
                    balance: shares[index],
                    user_id: debtor.user_id,
                    parent_id: entryID,
                });
            }
            res.json({ id: entryID });
        } catch (error) {
            res.status(500).json({ message: "Failure to create Expense", error: error.message });
        }
    });

    route.put("/", async (req, res) => {
        try {
            // Parse Post Body
            const requestData = req.body;
            // Update the attached entry, need to contain "id" to find the right one
            const response = await Database.updateEntry( "expenses", requestData );
            res.json({ message: response ? "Success" : "Failure" });
        } catch (error) {
            res.status(500).json({ message: "Failure to update EXPENSE", error: error });
        }
    });

    route.delete("/", async (req, res) => {
        try {
            const requestData = req.body;

            // Check if the request data contains an "id" field
            if (!requestData.id) {
                return res.status(400).json({ message: "Bad Request: Missing 'id' field in request data" });
            }

            // Delete the expense, and the shares that were split from it
            await Database.deleteEntry("expenses", { parent_id: requestData.id });
            const response = await Database.deleteEntry("expenses", { id: requestData.id });

            // Check if the delete was successful
            if (response) { res.json({ message: "Success" });
            } else {
                res.status(404).json({ message: "Not Found: Entry with specified ID not found" });
            }
        } catch (error) {
            res.status(500).json({ message: "Failure to delete EXPENSE", error: error });
        }
    });


    // Pay off some or all of one member's share. The same amount comes off
    // what the person who covered the expense is still owed.
    route.post("/pay", async (req, res) => {
        try {
            const { expense_id, amount } = req.body;
            if (!expense_id || !(amount > 0)) {
                return res.status(400).json({ message: "Invalid request data" });
            }

            const share = await Database.getEntry("expenses", { id: expense_id });
            if (!share) return res.status(404).json({ message: "Expense not found" });
            if (!share.parent_id) {
                return res.status(400).json({ message: "This expense is owed to you, so there is nothing to pay" });
            }
            if (toCents(amount) > toCents(share.balance)) {
                return res.status(400).json({ message: "Payment is more than the balance owing" });
            }

            const parent = await Database.getEntry("expenses", { id: share.parent_id });
            for (const expense of [share, parent].filter(Boolean)) {
                const balance = toDollars(toCents(expense.balance) - toCents(amount));
                await Database.updateEntry("expenses", { id: expense.id, balance });
            }
            res.json({ message: "Payment successful" });
        } catch (error) {
            console.error("Error processing payment:", error);
            res.status(500).json({ message: "Failure to process payment", error: error.message });
        }
    });
}

const toCents = (dollars) => Math.round(dollars * 100);
const toDollars = (cents) => cents / 100;

// Split a total into equal shares that add up exactly, in whole cents.
// Any leftover cents go to the first shares.
export function splitEvenly(total, people) {
    const cents = toCents(total);
    const share = Math.floor(cents / people);
    const leftover = cents % people;
    return Array.from({ length: people }, (_, i) => toDollars(share + (i < leftover ? 1 : 0)));
}
