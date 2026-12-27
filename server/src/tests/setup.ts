import os from "os";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

let mongo: MongoMemoryServer;

beforeAll(async () => {
  mongo =
    await MongoMemoryServer.create();

  const uri =
    mongo.getUri();

  // the driver loads "os" with a dynamic import, which Jest does not support
  await mongoose.connect(uri, {
    runtimeAdapters: { os },
  });
});

afterEach(async () => {
  const collections =
    mongoose.connection.collections;

  for (const key in collections) {
    const collection =
      collections[key];

    if (collection) {
      await collection.deleteMany({});
    }
  }
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
  await mongo.stop();
});