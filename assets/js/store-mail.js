document.querySelectorAll('.email-link').forEach(element => {
    const emailUser = "hello";
    const emailDomain = "chensio.com";
    const emailText = `${emailUser}@${emailDomain}`;
    const emailLink = `<a href="mailto:${emailText}">${emailText}</a>`;
    element.innerHTML = emailLink;
});

document.querySelectorAll('.tel-link').forEach(element => {
    const telfirst = "+34 689";
    const telsecond = "959 572";
    const telText = `${telfirst} ${telsecond}`;
    const telLink = `<a href="tel:${telText}">${telText}</a>`;
    element.innerHTML = telLink;
});
