/*
 * One-page helpers:
 *  - highlights the menu link for the section you're looking at
 *  - "[+] expand all" / "[-] collapse all" for the job lists
 */
(() => {
    const links = Array.from(document.querySelectorAll('.nav-links a[data-section]'));
    const sections = links.map(a => document.getElementById(a.dataset.section)).filter(Boolean);

    function setActive(id) {
        links.forEach(a => a.classList.toggle('active', a.dataset.section === id));
    }

    function update() {
        // the active section is the last one whose top has passed 40% of the screen
        const line = window.innerHeight * 0.4;
        let current = sections[0] && sections[0].id;
        for (const s of sections) {
            if (s.getBoundingClientRect().top <= line) current = s.id;
        }
        // at the very bottom, the last section wins even if it's short
        if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
            current = sections[sections.length - 1].id;
        }
        setActive(current);
    }

    let ticking = false;
    window.addEventListener('scroll', () => {
        if (!ticking) {
            requestAnimationFrame(() => { update(); ticking = false; });
            ticking = true;
        }
    }, { passive: true });
    window.addEventListener('resize', update);
    update();

    // expand / collapse all jobs
    document.querySelectorAll('.expand-all').forEach(btn => {
        const scope = document.querySelector(btn.dataset.target) || document;
        const items = Array.from(scope.querySelectorAll('details.experience-details'));
        const refresh = () => {
            const allOpen = items.every(d => d.open);
            btn.textContent = allOpen ? '[-] collapse all' : '[+] expand all';
        };
        btn.addEventListener('click', () => {
            const open = !items.every(d => d.open);
            items.forEach(d => { d.open = open; });
            refresh();
        });
        items.forEach(d => d.addEventListener('toggle', refresh));
    });
})();
