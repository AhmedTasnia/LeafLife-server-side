const express = require('express');
const app = express();
const port = process.env.PORT || 3000;
require('dotenv').config();
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const cors = require('cors');

app.use(cors());
app.use(express.json());

// MongoDB URI
const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASSWORD}@cluster0.z4rbelh.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

// MongoDB client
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
        // const exploreGardeners = db.collection("allGardeners");





        app.post('/tips', async (req, res) => {
            const tip = req.body;
            try {
                const result = await tipsCollection.insertOne(tip);
                res.status(201).send(result);
            } catch (error) {
                res.status(500).send({ error: 'Failed to insert tip' });
            }
        });



        app.get('/tips', async (req, res) => {
            try {
                const tips = await tipsCollection.find().toArray();
                res.send(tips);
            } catch (error) {
                res.status(500).send({ error: 'Failed to fetch tips' });
            }
        });

        app.get('/allGardeners', async (req, res) => {
            try {
                const allGardeners = await gardenersCollection.find().toArray();
                res.send(allGardeners);
            } catch (error) {
                res.status(500).send({ error: 'Failed to fetch gardeners' });
            }
        });

        app.get('/gardeners', async (req, res) => {
            try {
                const query = {
                    status: "Active"
                }
                const gardeners = await gardenersCollection.find(query).limit(6).toArray();
                res.send(gardeners);
            } catch (error) {
                res.status(500).send({ error: 'Failed to fetch gardeners' });
            }
        });



        app.get('/tips/:id', async (req, res) => {
            try {
                const id = req.params.id;
                // console.log(id);
                const query = { _id: new ObjectId(id) };
                const tip = await tipsCollection.findOne(query);

                if (!tip) {
                    return res.status(404).send({ error: 'Tip not found' });
                }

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

                // Use $inc operator to increment likes by 1
                const updateResult = await tipsCollection.updateOne(query, { $inc: { likes: 1 } });

                if (updateResult.matchedCount === 0) {
                    return res.status(404).send({ error: 'Tip not found' });
                }

                // Optionally, fetch updated tip after increment
                const updatedTip = await tipsCollection.findOne(query);

                res.send(updatedTip);
            } catch (error) {
                console.error('Error updating likes:', error);
                res.status(500).send({ error: 'Failed to update likes' });
            }
        });


        app.get('/', (req, res) => {
            res.send('Welcome to Garden');
        });

        console.log("Connected to MongoDB.");
    } catch (err) {
        console.error(" MongoDB connection error:", err);
    }
}

run().catch(console.dir);

// Start server
app.listen(port, () => {
    console.log(` Server is running on port ${port}`);
});
