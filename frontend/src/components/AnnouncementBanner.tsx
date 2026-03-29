import { useState, useEffect } from 'react';
import { Megaphone, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../api/axios';

interface Announcement {
    _id: string;
    title: string;
    message: string;
    sender_role: string;
}

const AnnouncementBanner = () => {
    const [announcement, setAnnouncement] = useState<Announcement | null>(null);
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        const fetchAnnouncement = async () => {
            try {
                const res = await api.get('/api/announcements');
                if (res.data && res.data.length > 0) {
                    setAnnouncement(res.data[0]);
                    setIsVisible(true);
                }
            } catch (err) {
                console.error("Failed to fetch announcements");
            }
        };
        fetchAnnouncement();
    }, []);

    if (!isVisible || !announcement) return null;

    return (
        <AnimatePresence>
            <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="relative overflow-hidden"
                style={{ background: 'linear-gradient(90deg, #7c3aed, #a855f7)' }}
            >
                <div className="max-w-7xl mx-auto px-4 py-3 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between flex-wrap">
                        <div className="w-0 flex-1 flex items-center">
                            <span className="flex p-2 rounded-lg bg-indigo-800 bg-opacity-40">
                                <Megaphone className="h-5 w-5 text-white" aria-hidden="true" />
                            </span>
                            <div className="ml-3 font-medium text-white truncate">
                                <span className="md:hidden text-xs font-bold uppercase tracking-wider bg-white/20 px-1.5 py-0.5 rounded mr-2">
                                    {announcement.sender_role}
                                </span>
                                <span className="hidden md:inline font-bold uppercase tracking-widest text-[10px] bg-white/20 px-2 py-1 rounded mr-3">
                                    {announcement.sender_role}
                                </span>
                                <span className="text-sm">
                                    <strong className="mr-2">{announcement.title}:</strong>
                                    {announcement.message}
                                </span>
                            </div>
                        </div>
                        <div className="order-3 mt-2 flex-shrink-0 w-full sm:order-2 sm:mt-0 sm:w-auto">
                            <button
                                onClick={() => setIsVisible(false)}
                                className="flex items-center justify-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-indigo-600 bg-white hover:bg-indigo-50 transition-colors"
                            >
                                Dismiss
                            </button>
                        </div>
                        <div className="order-2 flex-shrink-0 sm:order-3 sm:ml-3">
                            <button
                                type="button"
                                onClick={() => setIsVisible(false)}
                                className="-mr-1 flex p-2 rounded-md hover:bg-white/10 focus:outline-none sm:-mr-2 transition-colors"
                            >
                                <span className="sr-only">Dismiss</span>
                                <X className="h-5 w-5 text-white" aria-hidden="true" />
                            </button>
                        </div>
                    </div>
                </div>
            </motion.div>
        </AnimatePresence>
    );
};

export default AnnouncementBanner;
