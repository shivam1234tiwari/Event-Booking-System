
const request = require("supertest");
const mongoose = require("mongoose");
const os = require("os");
const { MongoMemoryServer } = require("mongodb-memory-server");
const User = require("../models/user.model");
const app = require("../app");

let mongoServer;

jest.setTimeout(60000);


beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create({
    binary: {
      version: "7.0.14",
    },
  });

  await mongoose.connect(mongoServer.getUri(), {
    serverSelectionTimeoutMS: 30000,
    runtimeAdapters: {
      os: os,
    },
  });
}, 60000);

afterEach(async () => {
  if (mongoose.connection.readyState === 1) {
    await mongoose.connection.db.dropDatabase();
  }
});

afterAll(async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }

  if (mongoServer) {
    await mongoServer.stop();
  }
}, 60000);

describe("POST /api/auth/register", () => {
  const userData = {
    name: "Rahul",
    email: "rahul@example.com",
    password: "Password@123",
  };

  it("should register a new user successfully", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send(userData);

    expect(response.statusCode).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.user.email).toBe(userData.email);
    expect(response.body.token).toBeDefined();
  });

  it("should prevent duplicate email registration", async () => {
    await request(app)
      .post("/api/auth/register")
      .send(userData);

    const response = await request(app)
      .post("/api/auth/register")
      .send(userData);

    expect(response.statusCode).toBe(409);
    expect(response.body.success).toBe(false);
  });

  it("should reject registration with missing fields", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Rahul",
        email: "rahul@example.com",
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.success).toBe(false);
  });

  it("should reject password shorter than 8 characters", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        ...userData,
        email: "short@example.com",
        password: "12345",
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.success).toBe(false);
  });

  it("should store password in hashed format", async () => {
    await request(app)
      .post("/api/auth/register")
      .send(userData);

    const user = await User.findOne({
      email: userData.email,
    });

    expect(user).toBeDefined();
    expect(user.password).not.toBe(userData.password);
  });
});


describe("POST /api/auth/login", () => {
  const userData = {
    name: "Rahul",
    email: "rahul@example.com",
    password: "Password@123",
  };

  beforeEach(async () => {
    await request(app)
      .post("/api/auth/register")
      .send(userData);
  });

  it("should login with valid credentials", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: userData.email,
        password: userData.password,
      });

    expect(response.statusCode).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.token).toBeDefined();
  });

  it("should reject incorrect password", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: userData.email,
        password: "WrongPassword@123",
      });

    expect(response.statusCode).toBe(401);
    expect(response.body.success).toBe(false);
  });

  it("should reject unknown email", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: "unknown@example.com",
        password: "Password@123",
      });

    expect(response.statusCode).toBe(401);
    expect(response.body.success).toBe(false);
  });

  it("should reject missing password", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: userData.email,
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.success).toBe(false);
  });
});
