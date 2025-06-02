const express = require('express');
const app = express();
const port = process.env.PORT || 3000;
require('dotenv').config();
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const cors = require('cors');

app.use(cors());
app.use(express.json());

const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASSWORD}@cluster0.z4rbelh.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

const client = new MongoClient(uri, {
    serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
    }
});

async function run() {
    try {
        await client.connect();
        const db = client.db("gardenTipsDB");
        const tipsCollection = db.collection("tips");
        const gardenersCollection = db.collection("gardeners");

        app.post('/tips', async (req, res) => {
            const { title, category, difficulty, imageUrl, userEmail } = req.body;

            if (!userEmail) {
                return res.status(400).send({ error: 'User email is required' });
            }
            const newTip = { title, category, difficulty, imageUrl, userEmail, createdAt: new Date() };
            const result = await tipsCollection.insertOne(newTip);
            res.status(201).send(result);
        });

        app.get('/tips', async (req, res) => {
            try {
                const email = req.query.email;
                let tips = email
                    ? await tipsCollection.find({ userEmail: email }).toArray()
                    : await tipsCollection.find().toArray();
                res.send(tips);
            } catch (err) {
                console.error('Error fetching tips:', err);
                res.status(500).send({ error: 'Internal server error' });
            }
        });

        app.get('/tips/:id', async (req, res) => {
            try {
                const id = req.params.id;
                const query = { _id: new ObjectId(id) };
                const tip = await tipsCollection.findOne(query);
                if (!tip) return res.status(404).send({ error: 'Tip not found' });
                res.send(tip);
            } catch (error) {
                console.error('Error fetching tip:', error);
                res.status(500).send({ error: 'Failed to fetch tip' });
            }
        });

        app.put('/tips/:id', async (req, res) => {
            try {
                const id = req.params.id;
                const query = { _id: new ObjectId(id) };
                const updateResult = await tipsCollection.updateOne(query, { $inc: { likes: 1 } });

                if (updateResult.matchedCount === 0) {
                    return res.status(404).send({ error: 'Tip not found' });
                }

                const updatedTip = await tipsCollection.findOne(query);
                res.send(updatedTip);
            } catch (error) {
                console.error('Error updating likes:', error);
                res.status(500).send({ error: 'Failed to update likes' });
            }
        });

        app.put('/update-tip/:id', async (req, res) => {
    try {
        const id = req.params.id;
        const updatedFields = req.body;

        // Optional safeguard: Prevent updating email or user info
        delete updatedFields.userEmail;
        delete updatedFields.userName;

        // Check if any fields provided
        if (!Object.keys(updatedFields).length) {
            return res.status(400).send({ error: 'No fields provided for update' });
        }

        const query = { _id: new ObjectId(id) };
        const updateDoc = {
            $set: updatedFields
        };

        const result = await tipsCollection.updateOne(query, updateDoc);

        if (result.matchedCount === 0) {
            return res.status(404).send({ error: 'Tip not found' });
        }

        // Fetch updated tip
        const updatedTip = await tipsCollection.findOne(query);
        res.send(updatedTip);
    } catch (error) {
        console.error('Error updating tip:', error);
        res.status(500).send({ error: 'Failed to update tip' });
    }
});

        // Delete tip
        app.delete('/tips/:id', async (req, res) => {
            try {
                const id = req.params.id;
                const result = await tipsCollection.deleteOne({ _id: new ObjectId(id) });

                if (result.deletedCount === 0) {
                    return res.status(404).send({ error: 'Tip not found' });
                }

                res.send({ message: 'Tip deleted successfully' });
            } catch (error) {
                console.error('Error deleting tip:', error);
                res.status(500).send({ error: 'Failed to delete tip' });
            }
        });

        app.get('/gardeners', async (req, res) => {
            try {
                const gardeners = await gardenersCollection.find({ status: "Active" }).limit(6).toArray();
                res.send(gardeners);
            } catch (error) {
                res.status(500).send({ error: 'Failed to fetch gardeners' });
            }
        });

        app.get('/allGardeners', async (req, res) => {
            try {
                const allGardeners = await gardenersCollection.find().toArray();
                res.send(allGardeners);
            } catch (error) {
                res.status(500).send({ error: 'Failed to fetch all gardeners' });
            }
        });

        app.get('/top-gardener-tips', async (req, res) => {
            try {
                const result = await tipsCollection.aggregate([
                    {
                        $group: {
                            _id: "$userEmail",
                            count: { $sum: 1 }
                        }
                    },
                    { $sort: { count: -1 } },
                    { $limit: 1 }
                ]).toArray();

                if (result.length === 0) {
                    return res.status(404).send({ message: "No tips found" });
                }

                const topUserEmail = result[0]._id;

                const tips = await tipsCollection
                    .find({ userEmail: topUserEmail })
                    .limit(6)
                    .toArray();

                res.send(tips);
            } catch (error) {
                console.error(error);
                res.status(500).send({ error: 'Failed to fetch top gardener tips' });
            }
        });

        app.get('/', (req, res) => {
            res.send('Welcome to Garden');
        });

        console.log("Connected to MongoDB.");
    } catch (err) {
        console.error("MongoDB connection error:", err);
    }
}

run().catch(console.dir);

app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
});
