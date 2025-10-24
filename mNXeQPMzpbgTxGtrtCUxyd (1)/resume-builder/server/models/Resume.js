import mongoose from "mongoose";

const ResumeSchema = new mongoose.Schema({
    userId: {type: mongoose.Schema.Types.ObjectId, ref: "User"},
    title: {type: String, default: 'Untitled Resume'},
    public: { type: Boolean, default: false },
    template: { type: String, default: "classic" },
    accent_color: { type: String, default: "#3B82F6" },
    professional_summary: { type: String, default: '' },
    skills: [{ type: String }],
    personal_info: {
        image: {type: String, default: '' },
        full_name: {type: String, default: '' },
        name: {type: String, default: '' }, // Fallback for templates
        profession: {type: String, default: '' },
        email: {type: String, default: '' },
        phone: {type: String, default: '' },
        location: {type: String, default: '' },
        address: {type: String, default: '' }, // Fallback for templates
        linkedin: {type: String, default: '' },
        github: {type: String, default: '' },
        website: {type: String, default: '' },
    },
    experience: [
        {
            company: { type: String },
            position: { type: String },
            title: { type: String }, // Fallback for templates
            subTitle: { type: String }, // Fallback for templates
            start_date: { type: String },
            end_date: { type: String },
            date: { type: String }, // Fallback for templates
            description: { type: String },
            is_current: { type: Boolean },
        }
    ],
    project: [
        {
            name: { type: String },
            title: { type: String }, // Fallback for templates
            type: { type: String },
            subTitle: { type: String }, // Fallback for templates
            description: { type: String },
        }
    ],
    education: [
        {
            institution: { type: String },
            degree: { type: String },
            title: { type: String }, // Fallback for templates
            subTitle: { type: String }, // Fallback for templates
            field: { type: String },
            graduation_date: { type: String },
            date: { type: String }, // Fallback for templates
            gpa: { type: String },
        }
    ],
}, {timestamps: true, minimize: false})

const Resume = mongoose.model('Resume', ResumeSchema)

export default Resume