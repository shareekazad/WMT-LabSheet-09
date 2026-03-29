const express = require('express');
const mongoose = require('mongoose');
const Order = require('../models/Order');
const MenuItem = require('../models/MenuItem');
const router = express.Router();

// Total amount spent by a student
router.get('/total-spent/:studentId', async (req, res) => {
    try {
        const { studentId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(studentId)) {
            return res.status(400).json({ error: 'Invalid student ID' });
        }

        const result = await Order.aggregate([
            { $match: { student: new mongoose.Types.ObjectId(studentId) } },
            { $group: {
                    _id: '$student',
                    totalSpent: { $sum: '$totalPrice' }
                }}
        ]);

        const totalSpent = result.length > 0 ? result[0].totalSpent : 0;
        res.json({ studentId, totalSpent });
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ error: 'Server error' });
    }
});

// Top selling menu items
router.get('/top-menu-items', async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 5;

        const topItems = await Order.aggregate([
            { $unwind: '$items' },
            { $group: {
                    _id: '$items.menuItem',
                    totalQuantity: { $sum: '$items.quantity' }
                }},
            { $sort: { totalQuantity: -1 } },
            { $limit: limit }
        ]);

        const populatedItems = [];
        for (const item of topItems) {
            const menuItem = await MenuItem.findById(item._id);
            if (menuItem) {
                populatedItems.push({
                    menuItem: {
                        _id: menuItem._id,
                        name: menuItem.name,
                        price: menuItem.price,
                        category: menuItem.category
                    },
                    totalQuantity: item.totalQuantity
                });
            }
        }

        res.json(populatedItems);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ error: 'Server error' });
    }
});

// Daily order counts
router.get('/daily-orders', async (req, res) => {
    try {
        const dailyOrders = await Order.aggregate([
            {
                $group: {
                    _id: {
                        $dateToString: { format: '%Y-%m-%d', date: '$createdAt' }
                    },
                    orderCount: { $sum: 1 }
                }
            },
            { $sort: { _id: 1 } },
            {
                $project: {
                    date: '$_id',
                    orderCount: 1,
                    _id: 0
                }
            }
        ]);

        res.json(dailyOrders);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ error: 'Server error' });
    }
});

module.exports = router;
