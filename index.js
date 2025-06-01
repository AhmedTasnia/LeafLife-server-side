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

        // app.get('/tips', async (req, res) => {
        //     try {
        //         const query = {
        //             status: "Active"
        //         }
        //         const tips = await gardenersCollection.find(query).limit(6).toArray();
        //         res.send(tips);
        //     } catch (error) {
        //         res.status(500).send({ error: 'Failed to fetch gardeners' });
        //     }
        // });
        // app.get("/tips", async (req, res) => {
        //     const email = req.query.email;
        //     const query = email ? { email } : {}; // filter only if email exists
        //     const tips = await tipsCollection.find(query).toArray();
        //     res.send(tips);
        // });

       app.get("/tips", async (req, res) => {
  const email = req.query.email;
  const tips = await tipsCollection.find({ userEmail: email }).toArray();
  res.send(tips);
});

        app.get('/tips', async (req, res) => {
    try {
        const result = await gardenersCollection.aggregate([
            // Filter only active tips
            { $match: { status: "Active" } },

            // Group by user and count tips
            {
                $group: {
                    _id: "$userEmail", // Change to your actual user identifier field
                    count: { $sum: 1 }
                }
            },

            // Sort by tip count descending
            { $sort: { count: -1 } },

            // Take the top one
            { $limit: 1 }
                ]).toArray();

                if (result.length === 0) {
                    return res.status(404).send({ message: "No tips found" });
                }

        const topUserEmail = result[0]._id;

        // Now fetch 6 tips from the top user
        const tips = await gardenersCollection
            .find({ status: "Active", userEmail: topUserEmail }) // Update key as needed
            .limit(6)
            .toArray();

        res.send(tips);
    } catch (error) {
        console.error(error);
        res.status(500).send({ error: 'Failed to fetch top gardener tips' });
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


        app.get('/', (req, res) => {
            res.send('Welcome to Garden');
            });

            console.log("Connected to MongoDB.");
        } catch (err) {
            console.error(" MongoDB connection error:", err);
        }
    }

        run().catch(console.dir);

        app.listen(port, () => {
            console.log(` Server is running on port ${port}`);
        });
