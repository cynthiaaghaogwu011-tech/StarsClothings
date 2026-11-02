const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const contactSchema = new Schema({ //creating a schema that says a contact message must have this fields. (The blueprint of what a contactmessage should contain).
    name: {
        type: String,
        required: true
    },
    email: {
    type: String,
    required: true
    },
    message: {
        type: String,
        required: true
    },
    subject: {
        type: String,
        default: "General Inquiry"
    },
    status: {
        type: String,
        enum: ["new", "read", "replied"],
        default: "new"
    }
},
    {
    timestamps: true
    }
);

const Contact = mongoose.model("Contact", contactSchema);  //Mongoose create a model called Contact using the rules in contactSchema. (Contact is the mongoose model my application uses to interact with Mongodb's contact data).

module.exports = Contact;