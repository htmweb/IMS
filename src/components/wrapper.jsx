import React, { useState } from 'react'
import Home from './pages/Home'

function Wrapper({page}) {
  
  return (
    <div className='wrapper'>
     {page}
    </div>
  )
}

export default Wrapper
