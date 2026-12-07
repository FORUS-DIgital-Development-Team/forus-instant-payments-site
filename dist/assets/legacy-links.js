const legacySections = ['approach', 'brazil', 'ethiopia', 'global-opportunity', 'india', 'markets', 'model', 'resources', 'south-africa'];
if (legacySections.includes(location.hash.slice(1))) location.replace("research.html" + location.hash);
