const express = require("express");
const router = express.Router(); //Creates router object specifically for contact-related routes.
const protectAdmin = require('../middleware/authMiddleware.js');
const { replyLimiter } = require("../middleware/rateLimiter.js");
const { contactValidationRules, handleValidationErrors } = require("../middleware/validateContact.js");
const {
    submitContact,
    getContacts,
    deleteContact,
    updateContactStatus,
    sendReply,
} = require("../controllers/contactController.js");

router.post("/", contactValidationRules, handleValidationErrors, submitContact);  //When a post req comes to /( a path inside this router), hand it over to submitContact.
router.post("/reply", protectAdmin, replyLimiter, sendReply);
router.get("/", protectAdmin, getContacts);  
router.put("/:id", protectAdmin, updateContactStatus);
router.delete("/:id", protectAdmin, deleteContact);

module.exports = router; 