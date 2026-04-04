// Grab all videos that have the 'hero-video' class (or any class you use for cards)
const allVideos = document.querySelectorAll('video');

const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.play(); // Play when visible
        } else {
            entry.target.pause(); // Pause when off-screen
        }
    });
}, { threshold: 0.1 }); // Trigger when 10% of the video is visible

allVideos.forEach(video => observer.observe(video));