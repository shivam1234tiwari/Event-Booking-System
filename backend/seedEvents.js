require("dotenv").config();

const mongoose = require("mongoose");
const Event = require("./models/event.model");
const User = require("./models/user.model");

const events = [
  {
    title: "Pune Music Festival 2027",
    description: "An exciting live music festival featuring popular artists and bands.",
    category: "Music",
    city: "Pune",
    venue: "Mahalaxmi Lawns",
    days: 30,
    price: 799,
    totalSeats: 500,
  },
  {
    title: "React and Node.js Developer Conference",
    description: "Learn modern full-stack development from experienced developers.",
    category: "Technology",
    city: "Pune",
    venue: "JW Marriott Pune",
    days: 45,
    price: 499,
    totalSeats: 300,
  },
  {
    title: "Standup Comedy Night",
    description: "Enjoy an evening of comedy and entertainment.",
    category: "Comedy",
    city: "Mumbai",
    venue: "The Habitat",
    days: 20,
    price: 599,
    totalSeats: 150,
  },
  {
    title: "Mumbai Startup Summit",
    description: "Connect with entrepreneurs, investors and startup founders.",
    category: "Business",
    city: "Mumbai",
    venue: "Bombay Exhibition Centre",
    days: 60,
    price: 999,
    totalSeats: 400,
  },
  {
    title: "Football Championship",
    description: "Experience an exciting football championship.",
    category: "Sports",
    city: "Mumbai",
    venue: "Cooperage Football Ground",
    days: 35,
    price: 299,
    totalSeats: 800,
  },
  {
    title: "Bangalore Tech Expo",
    description: "Explore innovations in AI, cloud computing and software development.",
    category: "Technology",
    city: "Bangalore",
    venue: "Bangalore International Exhibition Centre",
    days: 50,
    price: 699,
    totalSeats: 600,
  },
  {
    title: "Delhi Food Carnival",
    description: "Explore delicious food from different parts of India.",
    category: "Food",
    city: "Delhi",
    venue: "Jawaharlal Nehru Stadium",
    days: 25,
    price: 399,
    totalSeats: 500,
  },
  {
    title: "College Cultural Fest",
    description: "A celebration of music, dance, art and student talent.",
    category: "Education",
    city: "Pune",
    venue: "Sri Balaji University",
    days: 40,
    price: 199,
    totalSeats: 700,
  },
  {
    title: "Photography Workshop",
    description: "Learn photography techniques from professional photographers.",
    category: "Workshop",
    city: "Mumbai",
    venue: "Kala Ghoda Art Precinct",
    days: 18,
    price: 899,
    totalSeats: 80,
  },
  {
    title: "Marathon Pune 2027",
    description: "Join runners for an exciting city marathon.",
    category: "Sports",
    city: "Pune",
    venue: "Shivaji Nagar",
    days: 55,
    price: 499,
    totalSeats: 1000,
  },
  {
    title: "AI and Machine Learning Workshop",
    description: "Explore practical applications of AI and machine learning.",
    category: "Technology",
    city: "Hyderabad",
    venue: "HITEX Exhibition Centre",
    days: 65,
    price: 799,
    totalSeats: 250,
  },
  {
    title: "Bollywood Live Night",
    description: "Enjoy an energetic Bollywood music performance.",
    category: "Music",
    city: "Delhi",
    venue: "Indira Gandhi Arena",
    days: 70,
    price: 1199,
    totalSeats: 900,
  },
  {
    title: "Digital Marketing Masterclass",
    description: "Learn SEO, social media and digital marketing strategies.",
    category: "Workshop",
    city: "Bangalore",
    venue: "The Lalit Ashok",
    days: 28,
    price: 599,
    totalSeats: 120,
  },
  {
    title: "Cricket Fan Experience",
    description: "A special cricket-themed entertainment event for fans.",
    category: "Sports",
    city: "Mumbai",
    venue: "Wankhede Stadium",
    days: 80,
    price: 1499,
    totalSeats: 1000,
  },
  {
    title: "Art and Craft Exhibition",
    description: "Discover artwork and handmade crafts from local artists.",
    category: "Art",
    city: "Pune",
    venue: "Raja Ravi Varma Art Gallery",
    days: 22,
    price: 149,
    totalSeats: 200,
  },
  {
    title: "Entrepreneurship Bootcamp",
    description: "Understand business models, startup planning and growth.",
    category: "Business",
    city: "Hyderabad",
    venue: "T-Hub",
    days: 48,
    price: 899,
    totalSeats: 180,
  },
  {
    title: "Gaming and Esports Tournament",
    description: "Compete in an exciting gaming and esports tournament.",
    category: "Gaming",
    city: "Bangalore",
    venue: "Palace Grounds",
    days: 75,
    price: 499,
    totalSeats: 350,
  },
  {
    title: "Classical Dance Evening",
    description: "Experience beautiful classical Indian dance performances.",
    category: "Cultural",
    city: "Delhi",
    venue: "Kamani Auditorium",
    days: 32,
    price: 349,
    totalSeats: 250,
  },
  {
    title: "Career and Placement Fair",
    description: "Meet recruiters and explore career opportunities.",
    category: "Education",
    city: "Pune",
    venue: "Auto Cluster Exhibition Centre",
    days: 42,
    price: 0,
    totalSeats: 600,
  },
  {
    title: "Open Mic and Poetry Night",
    description: "An evening of poetry, storytelling and open mic performances.",
    category: "Entertainment",
    city: "Mumbai",
    venue: "Prithvi Theatre",
    days: 15,
    price: 199,
    totalSeats: 100,
  },
];

const seedEvents = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB Connected");

    const admin = await User.findOne({ role: "admin" });

    if (!admin) {
      throw new Error("Admin user not found. Create an admin account first.");
    }

    let inserted = 0;
    let skipped = 0;

    for (const item of events) {
      const eventDate = new Date();
      eventDate.setDate(eventDate.getDate() + item.days);
      eventDate.setHours(18, 0, 0, 0);

      const existingEvent = await Event.findOne({
        title: item.title,
        city: item.city,
      });

      if (existingEvent) {
        skipped++;
        continue;
      }

      const { days, ...eventData } = item;

      await Event.create({
        ...eventData,
        date: eventDate,
        availableSeats: item.totalSeats,
        createdBy: admin._id,
      });

      inserted++;
    }

    console.log(`Inserted: ${inserted}`);
    console.log(`Skipped existing: ${skipped}`);
    console.log("Event seeding completed!");
  } catch (error) {
    console.error("Seeding error:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seedEvents();
