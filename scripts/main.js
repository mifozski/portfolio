document.body.classList.add('js-ready');

const animatedElements = document.querySelectorAll(
  '.intro > *, .section-heading, .project, .contact > *'
);

const observer = new IntersectionObserver(
  entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;

      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    });
  },
  { threshold: 0.12, rootMargin: '0px 0px -5% 0px' }
);

animatedElements.forEach(element => observer.observe(element));