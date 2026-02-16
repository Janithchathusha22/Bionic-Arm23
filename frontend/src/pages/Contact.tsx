import React from 'react'

const Contact: React.FC = () => {
  const colomboCoordinates = '6.9271,79.8612'
  const colomboEmbedUrl = `https://maps.google.com/maps?q=${colomboCoordinates}&z=15&output=embed`
  const colomboMapUrl = `https://maps.google.com/?q=${colomboCoordinates}`

  return (
    <div className="static-page">
      <div className="container">
        <h1 className="page-title">Contact</h1>
        <div className="contact-grid">
          <section className="contact-card">
            <h2>General Support</h2>
            <p>Email: support@bionicarm.com</p>
            <p>Phone: +1 (555) 010-2030</p>
            <p>Hours: Monday to Friday, 9:00 AM - 6:00 PM</p>
          </section>

          <section className="contact-card">
            <h2>Sri Lanka Office (Colombo)</h2>
            <p>Address: Colombo, Sri Lanka</p>
            <p>Phone: +94 11 234 5678</p>
            <p>Email: colombo.office@bionicarm.com</p>

            <div className="contact-map-wrap">
              <iframe
                title="BionicArm Colombo Office Location"
                src={colomboEmbedUrl}
                loading="lazy"
                allowFullScreen
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
            <a
              className="contact-map-link"
              href={colomboMapUrl}
              target="_blank"
              rel="noreferrer"
            >
              Open in Google Maps
            </a>
          </section>
        </div>
      </div>
    </div>
  )
}

export default Contact
